-- =============================================================================
-- Admin, part 4: coupon + member management (PRD FR-ADM-07, user management)
--
--   coupons  admins may read (select grant + RLS policy); written only through
--            admin_save_coupon / admin_delete_coupon (security definer)
--   members  admin_list_users, admin_get_user read auth.users (email, last sign-in)
--            for admins; admin_set_user_role changes profiles.role
--
-- Rules: a coupon used by any order keeps its code and cannot be deleted (it is
-- deactivated instead); the usage limit can never drop below usage_count.
-- An admin cannot change their own role, so at least one admin always remains.
-- Adds no table or column and changes no existing migration.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Coupons: admin read access
-- -----------------------------------------------------------------------------
grant select on table public.coupons to authenticated;

create policy "coupons_select_admin" on public.coupons
  for select to authenticated using ((select public.is_admin()));

-- p_coupon keys: code, description, discount_type, discount_value, max_discount_amount,
--                min_subtotal, usage_limit, per_user_limit, starts_at, ends_at, is_active
-- Errors: MORI_FORBIDDEN, MORI_COUPON_NOT_FOUND, MORI_COUPON_CODE_TAKEN, MORI_COUPON_IN_USE,
--         MORI_COUPON_LIMIT_TOO_LOW, MORI_INVALID_COUPON
create function public.admin_save_coupon(p_coupon_id uuid, p_coupon jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_coupon_id;
  c public.coupons%rowtype;
  v_code text := upper(btrim(coalesce(p_coupon ->> 'code', '')));
  v_type public.discount_type;
  v_max integer;
  v_limit integer;
  v_starts timestamptz;
  v_ends timestamptz;
begin
  perform private.assert_admin();

  begin
    v_type   := (p_coupon ->> 'discount_type')::public.discount_type;
    v_max    := (p_coupon ->> 'max_discount_amount')::integer;
    v_limit  := (p_coupon ->> 'usage_limit')::integer;
    v_starts := (p_coupon ->> 'starts_at')::timestamptz;
    v_ends   := (p_coupon ->> 'ends_at')::timestamptz;
  exception when others then
    raise exception 'MORI_INVALID_COUPON' using errcode = 'P0001';
  end;

  if v_type is null or (v_starts is not null and v_ends is not null and v_ends <= v_starts)
     or char_length(coalesce(p_coupon ->> 'description', '')) > 200 then
    raise exception 'MORI_INVALID_COUPON' using errcode = 'P0001';
  end if;
  -- a cap only makes sense for percentage discounts
  if v_type = 'fixed_amount' then
    v_max := null;
  end if;

  begin
    if v_id is null then
      insert into public.coupons (
        code, description, discount_type, discount_value, max_discount_amount, min_subtotal,
        usage_limit, per_user_limit, starts_at, ends_at, is_active
      ) values (
        v_code,
        nullif(btrim(coalesce(p_coupon ->> 'description', '')), ''),
        v_type,
        (p_coupon ->> 'discount_value')::integer,
        v_max,
        coalesce((p_coupon ->> 'min_subtotal')::integer, 0),
        v_limit,
        coalesce((p_coupon ->> 'per_user_limit')::integer, 1),
        v_starts,
        v_ends,
        coalesce((p_coupon ->> 'is_active')::boolean, true)
      )
      returning id into v_id;
    else
      select * into c from public.coupons where id = v_id for update;
      if not found then
        raise exception 'MORI_COUPON_NOT_FOUND' using errcode = 'P0001';
      end if;
      -- members may already have the code (and orders keep it): it cannot change once used
      if c.code <> v_code and exists (select 1 from public.orders o where o.coupon_id = c.id) then
        raise exception 'MORI_COUPON_IN_USE' using errcode = 'P0001';
      end if;
      if v_limit is not null and v_limit < c.usage_count then
        raise exception 'MORI_COUPON_LIMIT_TOO_LOW' using errcode = 'P0001', detail = c.usage_count::text;
      end if;
      update public.coupons set
        code                = v_code,
        description         = nullif(btrim(coalesce(p_coupon ->> 'description', '')), ''),
        discount_type       = v_type,
        discount_value      = (p_coupon ->> 'discount_value')::integer,
        max_discount_amount = v_max,
        min_subtotal        = coalesce((p_coupon ->> 'min_subtotal')::integer, 0),
        usage_limit         = v_limit,
        per_user_limit      = coalesce((p_coupon ->> 'per_user_limit')::integer, 1),
        starts_at           = v_starts,
        ends_at             = v_ends,
        is_active           = coalesce((p_coupon ->> 'is_active')::boolean, true)
      where id = v_id;
    end if;
  exception
    when unique_violation then
      raise exception 'MORI_COUPON_CODE_TAKEN' using errcode = 'P0001';
    when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
      raise exception 'MORI_INVALID_COUPON' using errcode = 'P0001';
  end;

  return v_id;
end;
$$;

-- Only never-used coupons can be deleted; used ones are deactivated instead.
create function public.admin_delete_coupon(p_coupon_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  perform 1 from public.coupons where id = p_coupon_id for update;
  if not found then
    raise exception 'MORI_COUPON_NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.orders o where o.coupon_id = p_coupon_id) then
    raise exception 'MORI_COUPON_IN_USE' using errcode = 'P0001';
  end if;
  delete from public.coupons where id = p_coupon_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Members
-- -----------------------------------------------------------------------------

-- Member list with sign-in info and purchase totals (paid → delivered orders).
-- Search matches name, email or phone; newest members first.
create function public.admin_list_users(
  p_query text default null,
  p_role public.user_role default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  email text,
  display_name text,
  phone text,
  role public.user_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed boolean,
  order_count integer,
  total_spent bigint,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(btrim(coalesce(p_query, '')), '');
  v_pattern text;
begin
  perform private.assert_admin();
  if v_q is not null then
    -- user text is matched literally: escape the LIKE wildcards
    v_pattern := '%' || replace(replace(replace(left(v_q, 60), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  return query
  with base as (
    select p.id, u.email::text as email, p.display_name, p.phone, p.role, p.created_at,
           u.last_sign_in_at, (u.email_confirmed_at is not null) as email_confirmed
      from public.profiles p
      join auth.users u on u.id = p.id
     where (p_role is null or p.role = p_role)
       and (v_pattern is null or p.display_name ilike v_pattern or u.email ilike v_pattern or p.phone like v_pattern)
  ),
  page as (
    select b.*, count(*) over () as total_count
      from base b
     order by b.created_at desc, b.id
     limit least(greatest(coalesce(p_limit, 20), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select pg.id, pg.email, pg.display_name, pg.phone, pg.role, pg.created_at, pg.last_sign_in_at, pg.email_confirmed,
         coalesce(s.n, 0)::integer, coalesce(s.spent, 0)::bigint, pg.total_count
    from page pg
    left join lateral (
      select count(*) as n, sum(o.total) as spent
        from public.orders o
       where o.user_id = pg.id and o.status in ('paid', 'processing', 'shipped', 'delivered')
    ) s on true
   order by pg.created_at desc, pg.id;
end;
$$;

create function public.admin_get_user(p_user_id uuid)
returns table (
  id uuid,
  email text,
  display_name text,
  phone text,
  role public.user_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed boolean,
  order_count integer,
  total_spent bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  return query
  select p.id, u.email::text, p.display_name, p.phone, p.role, p.created_at, u.last_sign_in_at,
         (u.email_confirmed_at is not null),
         (select count(*)::integer from public.orders o where o.user_id = p.id and o.status in ('paid', 'processing', 'shipped', 'delivered')),
         (select coalesce(sum(o.total), 0)::bigint from public.orders o where o.user_id = p.id and o.status in ('paid', 'processing', 'shipped', 'delivered'))
    from public.profiles p
    join auth.users u on u.id = p.id
   where p.id = p_user_id;
end;
$$;

-- Errors: MORI_FORBIDDEN, MORI_CANNOT_CHANGE_SELF, MORI_USER_NOT_FOUND, MORI_LAST_ADMIN
create function public.admin_set_user_role(p_user_id uuid, p_role public.user_role)
returns public.user_role
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  perform private.assert_admin();
  if p_user_id = (select auth.uid()) then
    raise exception 'MORI_CANNOT_CHANGE_SELF' using errcode = 'P0001';
  end if;

  select role into v_role from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'MORI_USER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_role = p_role then
    return p_role;
  end if;
  if v_role = 'admin' and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'MORI_LAST_ADMIN' using errcode = 'P0001';
  end if;

  -- protect_profile_role lets this through: the caller is an admin
  update public.profiles set role = p_role where id = p_user_id;
  return p_role;
end;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges (admin checks happen inside each function)
-- -----------------------------------------------------------------------------
revoke execute on function
  public.admin_save_coupon(uuid, jsonb),
  public.admin_delete_coupon(uuid),
  public.admin_list_users(text, public.user_role, integer, integer),
  public.admin_get_user(uuid),
  public.admin_set_user_role(uuid, public.user_role)
from public, anon;

grant execute on function
  public.admin_save_coupon(uuid, jsonb),
  public.admin_delete_coupon(uuid),
  public.admin_list_users(text, public.user_role, integer, integer),
  public.admin_get_user(uuid),
  public.admin_set_user_role(uuid, public.user_role)
to authenticated, service_role;
