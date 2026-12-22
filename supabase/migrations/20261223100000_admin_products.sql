-- =============================================================================
-- Admin, part 1: dashboard + product management (PRD FR-ADM-01, FR-ADM-02)
--
--   table   public.product_images   (DATABASE_SCHEMA §4.2; variant_id left out for now)
--   bucket  storage "product-images" (public read, admin write, 5 MB, jpeg/png/webp/avif)
--   schema-private helper  private.assert_admin()
--   RPCs    admin_save_product, admin_set_product_status, admin_delete_product,
--           admin_dashboard
--
-- Products and variants stay writable only through these security definer
-- functions (no table write grants to members): each one checks is_admin(),
-- saves a product and its variants in one transaction, and logs every stock
-- change in inventory_adjustments. product_images rows are written directly by
-- admins under RLS. Changes no existing table or migration.
-- =============================================================================

create function private.assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'MORI_FORBIDDEN' using errcode = 'P0001';
  end if;
end;
$$;

-- only called from the security definer functions below (they run as the owner)
revoke all on function private.assert_admin() from public;

-- -----------------------------------------------------------------------------
-- product_images
-- -----------------------------------------------------------------------------
create table public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  storage_path text not null unique
    check (storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'),
  alt_text     text not null check (char_length(btrim(alt_text)) between 1 and 120),
  sort_order   integer not null default 0,
  width        integer check (width is null or width > 0),
  height       integer check (height is null or height > 0),
  created_at   timestamptz not null default now(),
  -- the file must live in the product's own folder: {product_id}/{uuid}.{ext}
  check (split_part(storage_path, '/', 1) = product_id::text)
);

comment on table public.product_images is 'Product photos in storage bucket product-images; the lowest sort_order is the cover';

create index product_images_product_idx on public.product_images (product_id, sort_order);

grant select on table public.product_images to anon, authenticated;
grant insert, update, delete on table public.product_images to authenticated;
grant select, insert, update, delete on table public.product_images to service_role;

alter table public.product_images enable row level security;

create policy "product_images_select_active_anon" on public.product_images
  for select to anon using (
    exists (
      select 1 from public.products p join public.categories c on c.id = p.category_id
      where p.id = product_id and p.status = 'active' and c.is_active
    )
  );

create policy "product_images_select_active_or_admin" on public.product_images
  for select to authenticated using (
    exists (
      select 1 from public.products p join public.categories c on c.id = p.category_id
      where p.id = product_id and p.status = 'active' and c.is_active
    )
    or (select public.is_admin())
  );

create policy "product_images_insert_admin" on public.product_images
  for insert to authenticated with check ((select public.is_admin()));
create policy "product_images_update_admin" on public.product_images
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "product_images_delete_admin" on public.product_images
  for delete to authenticated using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Storage bucket + policies (public bucket: files are readable by URL;
-- only admins may upload, replace, list or delete)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "product_images_bucket_select_admin" on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));
create policy "product_images_bucket_insert_admin" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "product_images_bucket_update_admin" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "product_images_bucket_delete_admin" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));

-- -----------------------------------------------------------------------------
-- admin_save_product: create or update a product with all of its variants
--
-- p_product  { category_id, slug, name, short_description, description, status,
--              tags[], option_name, tint, art{}, features[], specs[], featured_rank }
-- p_variants [{ id?, sku, name, price, compare_at_price, stock_quantity,
--              is_default, is_active }]  (1..20, exactly one default, the default active)
-- Variants missing from the list are deleted, or deactivated if they were ever ordered.
-- Errors: MORI_FORBIDDEN, MORI_PRODUCT_NOT_FOUND, MORI_INVALID_VARIANTS,
--         MORI_SLUG_TAKEN, MORI_SKU_TAKEN, MORI_CATEGORY_NOT_FOUND, MORI_INVALID_PRODUCT
-- -----------------------------------------------------------------------------
create function public.admin_save_product(p_product_id uuid, p_product jsonb, p_variants jsonb)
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
-- admin_set_product_status: quick publish / unpublish / archive from the list
-- -----------------------------------------------------------------------------
create function public.admin_set_product_status(p_product_id uuid, p_status public.product_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  if p_status = 'active' and not exists (
    select 1 from public.product_variants where product_id = p_product_id and is_active
  ) then
    raise exception 'MORI_INVALID_VARIANTS' using errcode = 'P0001';
  end if;
  update public.products
     set status = p_status,
         published_at = case when p_status = 'active' and published_at is null then now() else published_at end
   where id = p_product_id;
  if not found then
    raise exception 'MORI_PRODUCT_NOT_FOUND' using errcode = 'P0001';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_delete_product: hard delete only when never ordered (PRD: otherwise archive).
-- Returns the storage paths of its images so the caller can remove the files.
-- -----------------------------------------------------------------------------
create function public.admin_delete_product(p_product_id uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paths text[];
begin
  perform private.assert_admin();
  perform 1 from public.products where id = p_product_id for update;
  if not found then
    raise exception 'MORI_PRODUCT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.order_items where product_id = p_product_id) then
    raise exception 'MORI_PRODUCT_HAS_ORDERS' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(storage_path), '{}') into v_paths
  from public.product_images where product_id = p_product_id;
  delete from public.products where id = p_product_id;
  return v_paths;
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_dashboard: KPIs in Asia/Taipei days. Revenue counts paid, processing,
-- shipped and delivered orders by paid_at (refunded and cancelled excluded).
-- -----------------------------------------------------------------------------
create function public.admin_dashboard(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 30), 7), 90);
  v_today date := (now() at time zone 'Asia/Taipei')::date;
  v_month date := date_trunc('month', now() at time zone 'Asia/Taipei')::date;
  v_paid public.order_status[] := array['paid', 'processing', 'shipped', 'delivered']::public.order_status[];
  v_result jsonb;
begin
  perform private.assert_admin();

  with sales as (
    select o.id, o.total, (o.paid_at at time zone 'Asia/Taipei')::date as day
    from public.orders o
    where o.status = any (v_paid) and o.paid_at is not null
  )
  select jsonb_build_object(
    'today', jsonb_build_object(
      'revenue', coalesce((select sum(total) from sales where day = v_today), 0),
      'orders', (select count(*) from sales where day = v_today)),
    'month', jsonb_build_object(
      'revenue', coalesce((select sum(total) from sales where day >= v_month), 0),
      'orders', (select count(*) from sales where day >= v_month),
      'average', coalesce((select round(avg(total))::integer from sales where day >= v_month), 0)),
    'to_ship', (select count(*) from public.orders where status in ('paid', 'processing')),
    'pending_payment', (select count(*) from public.orders where status = 'pending_payment'),
    'customers', jsonb_build_object(
      'total', (select count(*) from public.profiles where role = 'customer'),
      'new_this_month', (select count(*) from public.profiles
                         where role = 'customer' and (created_at at time zone 'Asia/Taipei')::date >= v_month)),
    'products', jsonb_build_object(
      'active', (select count(*) from public.products where status = 'active'),
      'draft', (select count(*) from public.products where status = 'draft'),
      'archived', (select count(*) from public.products where status = 'archived')),
    'series', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'date', to_char(d, 'YYYY-MM-DD'),
               'revenue', coalesce(s.revenue, 0),
               'orders', coalesce(s.orders, 0)) order by d), '[]'::jsonb)
      from generate_series(v_today - (v_days - 1), v_today, interval '1 day') d
      left join (select day, sum(total) revenue, count(*) orders from sales group by day) s on s.day = d::date),
    'status_counts', (
      select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
      from (select status, count(*) n from public.orders group by status) c),
    'low_stock', (
      select coalesce(jsonb_agg(row_to_json(l)::jsonb order by l.stock, l.product_name), '[]'::jsonb)
      from (
        select v.id as variant_id, p.id as product_id, p.name as product_name, v.name as variant_name,
               v.sku, v.stock_quantity as stock,
               (select count(*) from public.product_variants s where s.product_id = p.id) as variant_count
        from public.product_variants v join public.products p on p.id = v.product_id
        where v.is_active and p.status <> 'archived' and v.stock_quantity <= 5
        order by v.stock_quantity, p.name
        limit 8
      ) l),
    'recent_orders', (
      select coalesce(jsonb_agg(row_to_json(r)::jsonb order by r.created_at desc), '[]'::jsonb)
      from (
        select o.id, o.order_number, o.status, o.total, o.created_at, pr.display_name as customer_name
        from public.orders o left join public.profiles pr on pr.id = o.user_id
        order by o.created_at desc
        limit 6
      ) r),
    'top_products', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb order by t.quantity desc, t.revenue desc), '[]'::jsonb)
      from (
        select oi.product_id, max(oi.product_name) as product_name,
               sum(oi.quantity)::integer as quantity, sum(oi.line_total)::integer as revenue
        from public.order_items oi join public.orders o on o.id = oi.order_id
        where o.status = any (v_paid) and (o.paid_at at time zone 'Asia/Taipei')::date > v_today - v_days
        group by oi.product_id
        order by quantity desc, revenue desc
        limit 5
      ) t),
    'days', v_days
  ) into v_result;

  return v_result;
end;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges: admins call them as `authenticated`; each checks is_admin().
-- -----------------------------------------------------------------------------
revoke all on function public.admin_save_product(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.admin_set_product_status(uuid, public.product_status) from public, anon;
revoke all on function public.admin_delete_product(uuid) from public, anon;
revoke all on function public.admin_dashboard(integer) from public, anon;
grant execute on function public.admin_save_product(uuid, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.admin_set_product_status(uuid, public.product_status) to authenticated, service_role;
grant execute on function public.admin_delete_product(uuid) to authenticated, service_role;
grant execute on function public.admin_dashboard(integer) to authenticated, service_role;
