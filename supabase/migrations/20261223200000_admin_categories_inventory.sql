-- =============================================================================
-- Admin, part 2: category + inventory management (PRD FR-ADM-03, FR-ADM-04)
--
--   RPCs    admin_save_category, admin_delete_category, admin_reorder_categories,
--           admin_adjust_inventory
--   access  admins may read inventory_adjustments (select grant + RLS policy)
--
-- Categories stay writable only through these security definer functions; each
-- one calls private.assert_admin(). Stock changes go through
-- admin_adjust_inventory, which locks the variant row, never lets stock go below
-- zero and writes the inventory_adjustments row in the same transaction.
-- Adds no table or column and changes no existing migration.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Categories
-- -----------------------------------------------------------------------------

-- p_category keys: slug, name, name_jp, icon_key, tint, description, is_active
create function public.admin_save_category(p_category_id uuid, p_category jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_category_id;
  v_icon text := p_category ->> 'icon_key';
  v_tint text := p_category ->> 'tint';
  v_constraint text;
begin
  perform private.assert_admin();

  -- the storefront maps these to fixed illustration / colour sets
  if v_icon is null or not (v_icon = any (array['stationery', 'home', 'kitchen', 'bath', 'scents', 'plush', 'bags', 'seasonal', 'notebook', 'tape', 'storage']))
     or v_tint is null or not (v_tint = any (array['sakura', 'matcha', 'sora', 'yuzu', 'fuji', 'momo', 'mochi'])) then
    raise exception 'MORI_INVALID_CATEGORY' using errcode = 'P0001';
  end if;

  begin
    if v_id is null then
      insert into public.categories (slug, name, name_jp, icon_key, tint, description, is_active, sort_order)
      values (
        p_category ->> 'slug',
        p_category ->> 'name',
        coalesce(p_category ->> 'name_jp', ''),
        v_icon,
        v_tint,
        nullif(p_category ->> 'description', ''),
        coalesce((p_category ->> 'is_active')::boolean, true),
        (select coalesce(max(c.sort_order), -1) + 1 from public.categories c)
      )
      returning id into v_id;
    else
      update public.categories set
        slug        = p_category ->> 'slug',
        name        = p_category ->> 'name',
        name_jp     = coalesce(p_category ->> 'name_jp', ''),
        icon_key    = v_icon,
        tint        = v_tint,
        description = nullif(p_category ->> 'description', ''),
        is_active   = coalesce((p_category ->> 'is_active')::boolean, true)
      where id = v_id;
      if not found then
        raise exception 'MORI_CATEGORY_NOT_FOUND' using errcode = 'P0001';
      end if;
    end if;
  exception
    when unique_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'categories_slug_key' then
        raise exception 'MORI_SLUG_TAKEN' using errcode = 'P0001';
      end if;
      raise;
    when check_violation or not_null_violation or invalid_text_representation then
      raise exception 'MORI_INVALID_CATEGORY' using errcode = 'P0001';
  end;

  return v_id;
end;
$$;

-- Products keep their category (on delete restrict): only empty categories can go.
create function public.admin_delete_category(p_category_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  if not exists (select 1 from public.categories c where c.id = p_category_id) then
    raise exception 'MORI_CATEGORY_NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.products p where p.category_id = p_category_id) then
    raise exception 'MORI_CATEGORY_HAS_PRODUCTS' using errcode = 'P0001';
  end if;
  delete from public.categories c where c.id = p_category_id;
end;
$$;

-- p_ids: every category id, in the new display order
create function public.admin_reorder_categories(p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  if p_ids is null
     or cardinality(p_ids) <> (select count(*) from public.categories)
     or cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) as x)
     or exists (select 1 from unnest(p_ids) as x where not exists (select 1 from public.categories c where c.id = x)) then
    raise exception 'MORI_INVALID_CATEGORY' using errcode = 'P0001';
  end if;
  update public.categories c set sort_order = o.ord - 1
  from unnest(p_ids) with ordinality as o (id, ord)
  where c.id = o.id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Inventory
-- -----------------------------------------------------------------------------

-- restock: stock + p_quantity; damaged: stock − p_quantity;
-- manual_correction: stock becomes p_quantity (a stock count). The delta is
-- computed under the row lock, so two admins never overwrite each other.
-- Returns the new stock.
create function public.admin_adjust_inventory(p_variant_id uuid, p_reason public.inventory_reason, p_quantity integer, p_note text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old integer;
  v_new integer;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform private.assert_admin();

  if p_reason not in ('restock', 'damaged', 'manual_correction')
     or p_quantity is null or p_quantity < 0 or p_quantity > 99999
     or (p_reason <> 'manual_correction' and p_quantity = 0)
     or char_length(coalesce(v_note, '')) > 200 then
    raise exception 'MORI_INVALID_ADJUSTMENT' using errcode = 'P0001';
  end if;

  select v.stock_quantity into v_old from public.product_variants v where v.id = p_variant_id for update;
  if not found then
    raise exception 'MORI_VARIANT_NOT_FOUND' using errcode = 'P0001';
  end if;

  v_new := case p_reason
    when 'restock' then v_old + p_quantity
    when 'damaged' then v_old - p_quantity
    else p_quantity
  end;
  if v_new < 0 then
    raise exception 'MORI_STOCK_NEGATIVE' using errcode = 'P0001';
  end if;
  if v_new > 99999 then
    raise exception 'MORI_INVALID_ADJUSTMENT' using errcode = 'P0001';
  end if;
  if v_new = v_old then
    raise exception 'MORI_NO_CHANGE' using errcode = 'P0001';
  end if;

  update public.product_variants set stock_quantity = v_new where id = p_variant_id;
  insert into public.inventory_adjustments (variant_id, delta, reason, note, created_by)
  values (p_variant_id, v_new - v_old, p_reason, v_note, v_uid);
  return v_new;
end;
$$;

-- Admins read the stock history in the app (members still see nothing).
grant select on table public.inventory_adjustments to authenticated;
create policy "inventory_adjustments_select_admin" on public.inventory_adjustments
  for select to authenticated using ((select public.is_admin()));

create index inventory_adjustments_created_at_idx on public.inventory_adjustments (created_at desc);

-- -----------------------------------------------------------------------------
-- Execute privileges
-- -----------------------------------------------------------------------------
revoke all on function public.admin_save_category(uuid, jsonb) from public, anon;
revoke all on function public.admin_delete_category(uuid) from public, anon;
revoke all on function public.admin_reorder_categories(uuid[]) from public, anon;
revoke all on function public.admin_adjust_inventory(uuid, public.inventory_reason, integer, text) from public, anon;
grant execute on function public.admin_save_category(uuid, jsonb) to authenticated, service_role;
grant execute on function public.admin_delete_category(uuid) to authenticated, service_role;
grant execute on function public.admin_reorder_categories(uuid[]) to authenticated, service_role;
grant execute on function public.admin_adjust_inventory(uuid, public.inventory_reason, integer, text) to authenticated, service_role;
