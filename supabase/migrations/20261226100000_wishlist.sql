-- =============================================================================
-- Wishlist (PRD FR-WISH-01 / 02): members save products to their account.
-- New: table public.wishlist_items (composite PK user_id + product_id, created_at),
--      a per-member limit (100) trigger, RLS (own rows only) and explicit grants.
-- No existing table, column or function is changed.
-- =============================================================================

create table public.wishlist_items (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- The PK serves lookups by member; this one serves "newest first" lists and product deletes.
create index wishlist_items_user_created_idx on public.wishlist_items (user_id, created_at desc);
create index wishlist_items_product_idx on public.wishlist_items (product_id);

create function public.limit_wishlist_items()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.wishlist_items w where w.user_id = new.user_id) >= 100 then
    raise exception 'MORI_WISHLIST_LIMIT' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_wishlist_items() from public, anon, authenticated;

create trigger limit_wishlist_items before insert on public.wishlist_items
  for each row execute function public.limit_wishlist_items();

-- New tables get no privileges by default on this project: grant only what RLS should allow.
-- Members add and remove rows; there is nothing to update.
grant select, insert, delete on table public.wishlist_items to authenticated;
grant select, insert, update, delete on table public.wishlist_items to service_role;

alter table public.wishlist_items enable row level security;

create policy "wishlist_items_select_own" on public.wishlist_items
  for select to authenticated using (user_id = (select auth.uid()));

-- Only products the member can see in the shop (active, in an active category) can be saved.
create policy "wishlist_items_insert_own" on public.wishlist_items
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.products p
       where p.id = product_id and p.status = 'active'
         and exists (select 1 from public.categories c where c.id = p.category_id and c.is_active)
    )
  );

create policy "wishlist_items_delete_own" on public.wishlist_items
  for delete to authenticated using (user_id = (select auth.uid()));
