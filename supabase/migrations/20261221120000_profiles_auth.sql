-- =============================================================================
-- Profiles & auth (DATABASE_SCHEMA §4.1, §5, §6, §9)
--
-- Creates:
--   type     public.user_role ('customer', 'admin')
--   table    public.profiles (1:1 with auth.users)
--   function public.set_updated_at()   trigger: keeps updated_at current
--   function public.is_admin()         used by RLS policies
--   function public.handle_new_user()  trigger on auth.users: creates the profile
--   function public.protect_profile_role() trigger: only admins may change role
--   RLS on profiles: a member reads / updates only their own row (admins read all)
--
-- Touches no existing table except adding one AFTER INSERT trigger on auth.users.
-- =============================================================================

create type public.user_role as enum ('customer', 'admin');

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  phone        text check (phone is null or phone ~ '^09[0-9]{8}$'),
  avatar_url   text,
  role         public.user_role not null default 'customer',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is 'Member data that is not part of auth.users. One row per user, created by trigger.';
comment on column public.profiles.phone is 'Taiwan mobile, normalised to 09xxxxxxxx (src/lib/taiwan.ts)';
comment on column public.profiles.role is 'Never writable by the member (column privileges + protect_profile_role trigger)';

-- -----------------------------------------------------------------------------
-- updated_at
-- -----------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- is_admin(): security definer so policies on profiles can call it without
-- recursing into profiles' own RLS.
-- -----------------------------------------------------------------------------
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- New auth user → profile. The display name comes from sign-up metadata, but
-- role is never read from metadata (the client controls it).
-- Trigger function: runs as the definer for auth.users inserts, not callable by clients.
-- -----------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 50);
begin
  if v_name = '' then
    v_name := left(split_part(coalesce(new.email, ''), '@', 1), 50);
  end if;
  if v_name = '' then
    v_name := '會員';
  end if;

  insert into public.profiles (id, display_name) values (new.id, v_name);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users created before this migration (e.g. test sign-ups) get a profile too.
insert into public.profiles (id, display_name)
select
  u.id,
  coalesce(
    nullif(left(btrim(coalesce(u.raw_user_meta_data ->> 'display_name', '')), 50), ''),
    nullif(left(split_part(coalesce(u.email, ''), '@', 1), 50), ''),
    '會員'
  )
from auth.users u
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- Role protection (defence in depth; column privileges below already block it)
-- -----------------------------------------------------------------------------
create function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not public.is_admin() then
    raise exception 'only admins can change a role' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- -----------------------------------------------------------------------------
-- Privileges: members may only touch these columns. No insert / delete from the
-- API: rows are created by the trigger and removed with the auth user (cascade).
-- -----------------------------------------------------------------------------
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, phone, avatar_url) on table public.profiles to authenticated;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
