-- =============================================================================
-- Admin, part 3: order management (PRD FR-ADM-04, FR-ADM-05)
--
--   RPCs    admin_update_order_status, admin_set_tracking_number
--   index   orders (status, created_at desc) for the admin list
--   change  admin_save_product keeps an existing variant's stock when the
--           payload leaves stock_quantity out (stock is edited only through
--           admin_adjust_inventory, so an open product form cannot overwrite it)
--
-- Status changes follow the §5.2 state machine (the existing trigger
-- enforce_order_status_transition still checks every update). Admins can not
-- mark orders paid: only the payment flow does that.
--   pending_payment → cancelled            stock + coupon use returned (release_order)
--   paid → processing → shipped → delivered  shipped needs a tracking number
--   paid / processing → refunded            never shipped: stock returned ('order_refunded')
--   delivered → refunded                    stock not returned (decided 2026/12/22:
--                                           returned goods are restocked by hand)
--   every refund lowers products.sold_count; coupon usage is kept.
-- Adds no table or column and changes no existing migration.
-- =============================================================================

create index orders_status_created_idx on public.orders (status, created_at desc);

-- -----------------------------------------------------------------------------
-- admin_update_order_status
-- Errors: MORI_FORBIDDEN, MORI_ORDER_NOT_FOUND, MORI_INVALID_TRANSITION,
--         MORI_TRACKING_REQUIRED, MORI_INVALID_NOTE
-- -----------------------------------------------------------------------------
create function public.admin_update_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_note text default null,
  p_tracking text default null
)
returns public.order_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  o public.orders%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_tracking text := nullif(btrim(coalesce(p_tracking, '')), '');
begin
  perform private.assert_admin();

  if v_note is not null and char_length(v_note) > 200 then
    raise exception 'MORI_INVALID_NOTE' using errcode = 'P0001';
  end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'MORI_ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;

  if not (
       (o.status = 'pending_payment' and p_status = 'cancelled')
    or (o.status = 'paid'            and p_status in ('processing', 'refunded'))
    or (o.status = 'processing'      and p_status in ('shipped', 'refunded'))
    or (o.status = 'shipped'         and p_status = 'delivered')
    or (o.status = 'delivered'       and p_status = 'refunded')
  ) then
    raise exception 'MORI_INVALID_TRANSITION' using errcode = 'P0001',
      detail = format('%s → %s', o.status, p_status);
  end if;

  if p_status = 'shipped' and (v_tracking is null or char_length(v_tracking) > 50) then
    raise exception 'MORI_TRACKING_REQUIRED' using errcode = 'P0001';
  end if;

  if p_status = 'cancelled' then
    -- returns stock and the coupon use, sets cancel_reason = 'admin'
    perform private.release_order(o.id, 'admin');
  else
    if p_status = 'refunded' then
      if o.status in ('paid', 'processing') then
        -- never shipped: the goods are still on the shelf
        perform 1 from public.product_variants v
          where v.id in (select oi.variant_id from public.order_items oi where oi.order_id = o.id)
          order by v.id for update;

        update public.product_variants v
           set stock_quantity = v.stock_quantity + s.qty
          from (select variant_id, sum(quantity)::integer as qty
                  from public.order_items where order_id = o.id group by variant_id) s
         where v.id = s.variant_id;

        insert into public.inventory_adjustments (variant_id, delta, reason, order_id, note, created_by)
        select variant_id, sum(quantity)::integer, 'order_refunded', o.id, '退款（未出貨）', v_uid
          from public.order_items where order_id = o.id group by variant_id;
      end if;

      update public.products p
         set sold_count = greatest(p.sold_count - s.qty, 0)
        from (select product_id, sum(quantity)::integer as qty
                from public.order_items where order_id = o.id group by product_id) s
       where p.id = s.product_id;
    end if;

    update public.orders
       set status = p_status,
           tracking_number = case when p_status = 'shipped' then v_tracking else tracking_number end
     where id = o.id;
  end if;

  -- log_order_status wrote the history row in this transaction; attach the note
  if v_note is not null then
    update public.order_status_history
       set note = v_note
     where id = (select max(h.id) from public.order_status_history h where h.order_id = o.id);
  end if;

  return p_status;
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_set_tracking_number: fix a mistyped number on a shipped / delivered order
-- Errors: MORI_FORBIDDEN, MORI_ORDER_NOT_FOUND, MORI_INVALID_TRANSITION,
--         MORI_TRACKING_REQUIRED
-- -----------------------------------------------------------------------------
create function public.admin_set_tracking_number(p_order_id uuid, p_tracking text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tracking text := nullif(btrim(coalesce(p_tracking, '')), '');
  v_status public.order_status;
begin
  perform private.assert_admin();

  if v_tracking is null or char_length(v_tracking) > 50 then
    raise exception 'MORI_TRACKING_REQUIRED' using errcode = 'P0001';
  end if;

  select status into v_status from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'MORI_ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_status not in ('shipped', 'delivered') then
    raise exception 'MORI_INVALID_TRANSITION' using errcode = 'P0001', detail = v_status::text;
  end if;

  update public.orders set tracking_number = v_tracking where id = p_order_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_save_product (replaces the 20261223100000 version; only change: an
-- existing variant without stock_quantity keeps its current stock)
-- -----------------------------------------------------------------------------
create or replace function public.admin_save_product(p_product_id uuid, p_product jsonb, p_variants jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid := p_product_id;
  v_status public.product_status;
  v_old_status public.product_status;
  v_keep uuid[] := '{}';
  v_variant jsonb;
  v_index integer := 0;
  v_variant_id uuid;
  v_old_stock integer;
  v_new_stock integer;
  v_defaults integer;
  v_constraint text;
begin
  perform private.assert_admin();

  if jsonb_typeof(p_variants) <> 'array'
     or jsonb_array_length(p_variants) not between 1 and 20 then
    raise exception 'MORI_INVALID_VARIANTS' using errcode = 'P0001';
  end if;

  select count(*) into v_defaults
  from jsonb_array_elements(p_variants) e
  where coalesce((e ->> 'is_default')::boolean, false);
  if v_defaults <> 1 or exists (
    select 1 from jsonb_array_elements(p_variants) e
    where coalesce((e ->> 'is_default')::boolean, false) and not coalesce((e ->> 'is_active')::boolean, true)
  ) then
    raise exception 'MORI_INVALID_VARIANTS' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.categories where id = (p_product ->> 'category_id')::uuid) then
    raise exception 'MORI_CATEGORY_NOT_FOUND' using errcode = 'P0001';
  end if;

  v_status := coalesce(p_product ->> 'status', 'draft')::public.product_status;

  begin
    if v_id is null then
      insert into public.products (
        category_id, slug, name, short_description, description, status, tags, option_name,
        tint, art, features, specs, featured_rank, published_at
      ) values (
        (p_product ->> 'category_id')::uuid,
        p_product ->> 'slug',
        p_product ->> 'name',
        nullif(p_product ->> 'short_description', ''),
        nullif(p_product ->> 'description', ''),
        v_status,
        coalesce(array(select jsonb_array_elements_text(p_product -> 'tags')), '{}'),
        nullif(p_product ->> 'option_name', ''),
        p_product ->> 'tint',
        p_product -> 'art',
        coalesce(array(select jsonb_array_elements_text(p_product -> 'features')), '{}'),
        coalesce(p_product -> 'specs', '[]'::jsonb),
        (p_product ->> 'featured_rank')::smallint,
        case when v_status = 'active' then now() end
      )
      returning id into v_id;
    else
      select status into v_old_status from public.products where id = v_id for update;
      if not found then
        raise exception 'MORI_PRODUCT_NOT_FOUND' using errcode = 'P0001';
      end if;
      update public.products set
        category_id       = (p_product ->> 'category_id')::uuid,
        slug              = p_product ->> 'slug',
        name              = p_product ->> 'name',
        short_description = nullif(p_product ->> 'short_description', ''),
        description       = nullif(p_product ->> 'description', ''),
        status            = v_status,
        tags              = coalesce(array(select jsonb_array_elements_text(p_product -> 'tags')), '{}'),
        option_name       = nullif(p_product ->> 'option_name', ''),
        tint              = p_product ->> 'tint',
        art               = p_product -> 'art',
        features          = coalesce(array(select jsonb_array_elements_text(p_product -> 'features')), '{}'),
        specs             = coalesce(p_product -> 'specs', '[]'::jsonb),
        featured_rank     = (p_product ->> 'featured_rank')::smallint,
        published_at      = case when v_status = 'active' and published_at is null then now() else published_at end
      where id = v_id;
      -- clear the default first: the partial unique index allows one default per product
      update public.product_variants set is_default = false where product_id = v_id and is_default;
    end if;

    for v_variant in select value from jsonb_array_elements(p_variants) loop
      v_variant_id := nullif(v_variant ->> 'id', '')::uuid;
      v_new_stock := (v_variant ->> 'stock_quantity')::integer;

      if v_variant_id is not null then
        select stock_quantity into v_old_stock
        from public.product_variants where id = v_variant_id and product_id = v_id for update;
        if not found then
          raise exception 'MORI_INVALID_VARIANTS' using errcode = 'P0001';
        end if;
        -- stock is changed through admin_adjust_inventory; keep it when left out
        v_new_stock := coalesce(v_new_stock, v_old_stock);
        update public.product_variants set
          sku              = v_variant ->> 'sku',
          name             = v_variant ->> 'name',
          price            = (v_variant ->> 'price')::integer,
          compare_at_price = (v_variant ->> 'compare_at_price')::integer,
          stock_quantity   = v_new_stock,
          is_default       = coalesce((v_variant ->> 'is_default')::boolean, false),
          is_active        = coalesce((v_variant ->> 'is_active')::boolean, true),
          sort_order       = v_index
        where id = v_variant_id;
        if v_new_stock <> v_old_stock then
          insert into public.inventory_adjustments (variant_id, delta, reason, note, created_by)
          values (v_variant_id, v_new_stock - v_old_stock, 'manual_correction', '商品編輯', v_uid);
        end if;
      else
        insert into public.product_variants (
          product_id, sku, name, price, compare_at_price, stock_quantity, is_default, is_active, sort_order
        ) values (
          v_id,
          v_variant ->> 'sku',
          v_variant ->> 'name',
          (v_variant ->> 'price')::integer,
          (v_variant ->> 'compare_at_price')::integer,
          v_new_stock,
          coalesce((v_variant ->> 'is_default')::boolean, false),
          coalesce((v_variant ->> 'is_active')::boolean, true),
          v_index
        )
        returning id into v_variant_id;
        if v_new_stock > 0 then
          insert into public.inventory_adjustments (variant_id, delta, reason, note, created_by)
          values (v_variant_id, v_new_stock, 'restock', '新增規格', v_uid);
        end if;
      end if;

      v_keep := v_keep || v_variant_id;
      v_index := v_index + 1;
    end loop;

    -- variants left out: delete, or deactivate if order history points at them
    update public.product_variants v set is_active = false, is_default = false
    where v.product_id = v_id and not (v.id = any (v_keep))
      and exists (select 1 from public.order_items oi where oi.variant_id = v.id);
    delete from public.product_variants v
    where v.product_id = v_id and not (v.id = any (v_keep))
      and not exists (select 1 from public.order_items oi where oi.variant_id = v.id);
  exception
    when unique_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'products_slug_key' then
        raise exception 'MORI_SLUG_TAKEN' using errcode = 'P0001';
      elsif v_constraint = 'product_variants_sku_key' then
        raise exception 'MORI_SKU_TAKEN' using errcode = 'P0001';
      end if;
      raise;
    when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
      raise exception 'MORI_INVALID_PRODUCT' using errcode = 'P0001';
  end;

  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges (admin checks happen inside each function)
-- -----------------------------------------------------------------------------
revoke execute on function
  public.admin_update_order_status(uuid, public.order_status, text, text),
  public.admin_set_tracking_number(uuid, text)
from public, anon;

grant execute on function
  public.admin_update_order_status(uuid, public.order_status, text, text),
  public.admin_set_tracking_number(uuid, text)
to authenticated, service_role;
