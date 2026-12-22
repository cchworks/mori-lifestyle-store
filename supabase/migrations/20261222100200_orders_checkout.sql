-- =============================================================================
-- Checkout & orders (DATABASE_SCHEMA §4.3 addresses, §4.4, §5, §5.1, §5.2)
--
-- Tables:    addresses, coupons, orders, order_items, order_status_history,
--            inventory_adjustments
-- Functions (callable by signed-in members, all money / stock logic here):
--   quote_checkout(items, shipping_method, coupon_code)  → price preview
--   place_order(items, shipping_method, address_id, pickup, coupon_code, note)
--   pay_order_simulated(order_id, succeed)   → decision A1: simulated payment
--   cancel_order(order_id)                   → pending orders only, restocks
--   expire_pending_orders()                  → cancels unpaid orders after 30 min
-- Internal helpers live in schema `private` (not exposed by the Data API).
--
-- The browser sends only variant ids + quantities. Prices, discounts, shipping
-- and stock are read and locked here, in one transaction (FR-CHK-05).
-- Shipping (decided 2026/12/22): home delivery NT$ 80, convenience store NT$ 60,
-- free when subtotal − discount ≥ NT$ 1,200. Unpaid orders expire after 30 min.
-- =============================================================================

create type public.order_status as enum
  ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.discount_type as enum ('percentage', 'fixed_amount');
create type public.shipping_method as enum ('home_delivery', 'convenience_store');
create type public.inventory_reason as enum
  ('restock', 'manual_correction', 'damaged', 'order_placed', 'order_cancelled', 'order_refunded');

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- addresses (member address book, max 5, one default)
-- -----------------------------------------------------------------------------
create table public.addresses (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  recipient_name text not null check (char_length(btrim(recipient_name)) between 1 and 20),
  phone          text not null check (phone ~ '^09[0-9]{8}$'),
  postal_code    text not null check (postal_code ~ '^[0-9]{3}([0-9]{2})?$'),
  city           text not null check (char_length(city) between 1 and 10),
  district       text not null check (char_length(btrim(district)) between 1 and 20),
  address_line1  text not null check (char_length(btrim(address_line1)) between 1 and 100),
  address_line2  text check (address_line2 is null or char_length(address_line2) <= 100),
  is_default     boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;

create trigger set_updated_at before update on public.addresses
  for each row execute function public.set_updated_at();

create function public.limit_addresses()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.addresses a where a.user_id = new.user_id) >= 5 then
    raise exception 'MORI_ADDRESS_LIMIT' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger limit_addresses before insert on public.addresses
  for each row execute function public.limit_addresses();

-- -----------------------------------------------------------------------------
-- coupons (members never read this table; they go through quote_checkout)
-- -----------------------------------------------------------------------------
create table public.coupons (
  id                  uuid primary key default gen_random_uuid(),
  code                text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  description         text,
  discount_type       public.discount_type not null,
  discount_value      integer not null check (discount_value > 0),
  max_discount_amount integer check (max_discount_amount is null or max_discount_amount > 0),
  min_subtotal        integer not null default 0 check (min_subtotal >= 0),
  usage_limit         integer check (usage_limit is null or usage_limit > 0),
  usage_count         integer not null default 0 check (usage_count >= 0),
  per_user_limit      integer not null default 1 check (per_user_limit > 0),
  starts_at           timestamptz,
  ends_at             timestamptz,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (discount_type <> 'percentage' or discount_value <= 100)
);

create trigger set_updated_at before update on public.coupons
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- orders, order_items, order_status_history, inventory_adjustments
-- -----------------------------------------------------------------------------
create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  order_number      text not null unique,
  user_id           uuid not null references public.profiles (id) on delete restrict,
  status            public.order_status not null default 'pending_payment',
  currency          char(3) not null default 'TWD',
  subtotal          integer not null check (subtotal >= 0),
  discount_total    integer not null default 0 check (discount_total >= 0 and discount_total <= subtotal),
  shipping_fee      integer not null check (shipping_fee >= 0),
  total             integer not null check (total = subtotal - discount_total + shipping_fee),
  coupon_id         uuid references public.coupons (id) on delete set null,
  coupon_code       text,
  shipping_method   public.shipping_method not null,
  shipping_address  jsonb not null,
  contact_email     text,
  customer_note     text check (customer_note is null or char_length(customer_note) <= 500),
  payment_reference text unique,
  expires_at        timestamptz not null,
  paid_at           timestamptz,
  shipped_at        timestamptz,
  delivered_at      timestamptz,
  cancelled_at      timestamptz,
  refunded_at       timestamptz,
  cancel_reason     text,
  tracking_number   text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on column public.orders.payment_reference is 'Simulated payment id (decision A1); Stripe ids would be added later';

create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_pending_expiry_idx on public.orders (expires_at) where status = 'pending_payment';

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid not null references public.products (id) on delete restrict,
  variant_id   uuid not null references public.product_variants (id) on delete restrict,
  product_slug text not null,
  product_name text not null,
  variant_name text,
  sku          text not null,
  media        jsonb not null,
  unit_price   integer not null check (unit_price > 0),
  quantity     integer not null check (quantity > 0),
  line_total   integer not null check (line_total = unit_price * quantity)
);

comment on column public.order_items.media is 'Snapshot of tint + art (stands in for image_path until product_images exist)';

create index order_items_order_idx on public.order_items (order_id);

create table public.order_status_history (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status   public.order_status not null,
  changed_by  uuid references public.profiles (id) on delete set null,
  note        text,
  created_at  timestamptz not null default now()
);

create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table public.inventory_adjustments (
  id         bigint generated always as identity primary key,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  delta      integer not null check (delta <> 0),
  reason     public.inventory_reason not null,
  order_id   uuid references public.orders (id) on delete set null,
  note       text,
  created_by uuid,
  created_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Order state machine (§5.2) + history
-- -----------------------------------------------------------------------------
create function public.enforce_order_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if not (
       (old.status = 'pending_payment' and new.status in ('paid', 'cancelled'))
    or (old.status = 'paid'            and new.status in ('processing', 'refunded'))
    or (old.status = 'processing'      and new.status in ('shipped', 'refunded'))
    or (old.status = 'shipped'         and new.status = 'delivered')
    or (old.status = 'delivered'       and new.status = 'refunded')
  ) then
    raise exception 'MORI_INVALID_TRANSITION' using errcode = 'P0001',
      detail = format('%s → %s', old.status, new.status);
  end if;

  case new.status
    when 'paid'      then new.paid_at      := coalesce(new.paid_at, now());
    when 'shipped'   then new.shipped_at   := coalesce(new.shipped_at, now());
    when 'delivered' then new.delivered_at := coalesce(new.delivered_at, now());
    when 'cancelled' then new.cancelled_at := coalesce(new.cancelled_at, now());
    when 'refunded'  then new.refunded_at  := coalesce(new.refunded_at, now());
    else null;
  end case;
  return new;
end;
$$;

create trigger enforce_order_status_transition before update of status on public.orders
  for each row execute function public.enforce_order_status_transition();

create function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
    values (
      new.id,
      case when tg_op = 'UPDATE' then old.status end,
      new.status,
      (select auth.uid()),
      case when new.status = 'cancelled' then new.cancel_reason end
    );
  end if;
  return null;
end;
$$;

revoke execute on function public.log_order_status() from public, anon, authenticated;

create trigger log_order_status after insert or update of status on public.orders
  for each row execute function public.log_order_status();

-- -----------------------------------------------------------------------------
-- private helpers
-- -----------------------------------------------------------------------------

-- Validates [{variant_id, quantity}] (1–30 lines, quantity 1–10 after merging duplicates).
create function private.parse_items(p_items jsonb)
returns table (variant_id uuid, quantity integer)
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'MORI_INVALID_ITEMS' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where jsonb_typeof(e) <> 'object'
       or jsonb_typeof(e -> 'variant_id') <> 'string'
       or (e ->> 'variant_id') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
       or jsonb_typeof(e -> 'quantity') <> 'number'
       or (e ->> 'quantity') !~ '^[0-9]{1,3}$'
  ) then
    raise exception 'MORI_INVALID_ITEMS' using errcode = 'P0001';
  end if;

  return query
    select (e ->> 'variant_id')::uuid, sum((e ->> 'quantity')::integer)::integer
    from jsonb_array_elements(p_items) e
    group by 1;

  if exists (
    select 1 from (
      select sum((e ->> 'quantity')::integer) as q
      from jsonb_array_elements(p_items) e
      group by (e ->> 'variant_id')::uuid
    ) s where s.q < 1 or s.q > 10
  ) then
    raise exception 'MORI_INVALID_ITEMS' using errcode = 'P0001';
  end if;
end;
$$;

-- Prices items from live rows. status: ok | insufficient_stock | unavailable
create function private.price_items(p_items jsonb)
returns table (
  variant_id uuid, product_id uuid, quantity integer, unit_price integer, compare_at_price integer,
  stock integer, status text, product_slug text, product_name text, variant_name text, sku text, media jsonb
)
language sql
stable
set search_path = ''
as $$
  select
    i.variant_id,
    p.id,
    i.quantity,
    v.price,
    v.compare_at_price,
    coalesce(v.stock_quantity, 0),
    case
      when v.id is null or not v.is_active or p.status <> 'active' or not c.is_active then 'unavailable'
      when v.stock_quantity < i.quantity then 'insufficient_stock'
      else 'ok'
    end,
    p.slug,
    p.name,
    case when (select count(*) from public.product_variants s where s.product_id = p.id) > 1 then v.name end,
    v.sku,
    case when p.id is null then null else jsonb_build_object('tint', p.tint, 'art', p.art) end
  from private.parse_items(p_items) i
  left join public.product_variants v on v.id = i.variant_id
  left join public.products p on p.id = v.product_id
  left join public.categories c on c.id = p.category_id
  order by i.variant_id;
$$;

create function private.shipping_fee(p_method public.shipping_method, p_amount integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_amount >= 1200 then 0
    when p_method = 'convenience_store' then 60
    else 80
  end;
$$;

-- Evaluates a coupon for a member and subtotal. Never raises: returns an error code instead.
create function private.evaluate_coupon(p_code text, p_user uuid, p_subtotal integer, p_lock boolean)
returns table (coupon_id uuid, code text, discount integer, error text, min_subtotal integer)
language plpgsql
set search_path = ''
as $$
declare
  c public.coupons%rowtype;
  v_used integer;
  v_discount integer;
begin
  if p_lock then
    select * into c from public.coupons x where x.code = upper(btrim(p_code)) for update;
  else
    select * into c from public.coupons x where x.code = upper(btrim(p_code));
  end if;

  if not found then
    return query select null::uuid, upper(btrim(p_code)), 0, 'MORI_COUPON_NOT_FOUND', null::integer;
    return;
  end if;
  if not c.is_active or (c.starts_at is not null and now() < c.starts_at) or (c.ends_at is not null and now() > c.ends_at) then
    return query select c.id, c.code, 0, 'MORI_COUPON_INACTIVE', null::integer;
    return;
  end if;
  if p_subtotal < c.min_subtotal then
    return query select c.id, c.code, 0, 'MORI_COUPON_MIN_SUBTOTAL', c.min_subtotal;
    return;
  end if;
  if c.usage_limit is not null and c.usage_count >= c.usage_limit then
    return query select c.id, c.code, 0, 'MORI_COUPON_USED_UP', null::integer;
    return;
  end if;
  select count(*) into v_used from public.orders o
    where o.user_id = p_user and o.coupon_id = c.id and o.status <> 'cancelled';
  if v_used >= c.per_user_limit then
    return query select c.id, c.code, 0, 'MORI_COUPON_ALREADY_USED', null::integer;
    return;
  end if;

  if c.discount_type = 'percentage' then
    v_discount := floor(p_subtotal * c.discount_value / 100.0)::integer;
    if c.max_discount_amount is not null then
      v_discount := least(v_discount, c.max_discount_amount);
    end if;
  else
    v_discount := c.discount_value;
  end if;
  return query select c.id, c.code, least(v_discount, p_subtotal), null::text, null::integer;
end;
$$;

-- Returns stock, reverts coupon usage and cancels. Caller holds the order row lock.
create function private.release_order(p_order_id uuid, p_reason text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'MORI_ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if o.status <> 'pending_payment' then
    raise exception 'MORI_ORDER_NOT_CANCELLABLE' using errcode = 'P0001';
  end if;

  -- Lock variants in a fixed order before restocking (same order as place_order).
  perform 1 from public.product_variants v
    where v.id in (select oi.variant_id from public.order_items oi where oi.order_id = o.id)
    order by v.id for update;

  update public.product_variants v
     set stock_quantity = v.stock_quantity + oi.quantity
    from public.order_items oi
   where oi.order_id = o.id and oi.variant_id = v.id;

  insert into public.inventory_adjustments (variant_id, delta, reason, order_id, note, created_by)
  select oi.variant_id, oi.quantity, 'order_cancelled', o.id, p_reason, (select auth.uid())
    from public.order_items oi where oi.order_id = o.id;

  if o.coupon_id is not null then
    update public.coupons set usage_count = greatest(usage_count - 1, 0) where id = o.coupon_id;
  end if;

  update public.orders set status = 'cancelled', cancel_reason = p_reason where id = o.id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Public RPCs
-- -----------------------------------------------------------------------------

create function public.expire_pending_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select id from public.orders
     where status = 'pending_payment' and expires_at < now()
     order by id
     for update skip locked
  loop
    perform private.release_order(r.id, 'expired');
    n := n + 1;
  end loop;
  return n;
end;
$$;

create function public.quote_checkout(
  p_items jsonb,
  p_shipping_method public.shipping_method default 'home_delivery',
  p_coupon_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_lines jsonb;
  v_subtotal integer;
  v_all_ok boolean;
  cp record;
  v_discount integer := 0;
  v_coupon jsonb := null;
  v_shipping integer;
begin
  if v_uid is null then
    raise exception 'MORI_UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select
    coalesce(jsonb_agg(jsonb_build_object(
      'variant_id', l.variant_id, 'product_id', l.product_id, 'product_slug', l.product_slug,
      'product_name', l.product_name, 'variant_name', l.variant_name, 'media', l.media,
      'quantity', l.quantity, 'unit_price', l.unit_price, 'compare_at_price', l.compare_at_price,
      'stock', l.stock, 'status', l.status,
      'line_total', case when l.status = 'ok' then l.unit_price * l.quantity else 0 end
    ) order by l.variant_id), '[]'::jsonb),
    coalesce(sum(case when l.status = 'ok' then l.unit_price * l.quantity else 0 end), 0)::integer,
    coalesce(bool_and(l.status = 'ok'), false)
  into v_lines, v_subtotal, v_all_ok
  from private.price_items(p_items) l;

  if p_coupon_code is not null and btrim(p_coupon_code) <> '' then
    select * into cp from private.evaluate_coupon(p_coupon_code, v_uid, v_subtotal, false);
    v_discount := cp.discount;
    v_coupon := jsonb_build_object('code', cp.code, 'applied', cp.error is null, 'error', cp.error, 'min_subtotal', cp.min_subtotal);
  end if;

  v_shipping := case when v_subtotal = 0 then 0 else private.shipping_fee(p_shipping_method, v_subtotal - v_discount) end;

  return jsonb_build_object(
    'lines', v_lines,
    'subtotal', v_subtotal,
    'discount_total', v_discount,
    'shipping_fee', v_shipping,
    'total', v_subtotal - v_discount + v_shipping,
    'free_shipping_threshold', 1200,
    'coupon', v_coupon,
    'can_place', v_all_ok and v_subtotal > 0 and (v_coupon is null or (v_coupon ->> 'applied')::boolean)
  );
end;
$$;

create function public.place_order(
  p_items jsonb,
  p_shipping_method public.shipping_method,
  p_address_id uuid default null,
  p_pickup jsonb default null,
  p_coupon_code text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_shipping_address jsonb;
  v_bad uuid[];
  v_subtotal integer;
  cp record;
  v_coupon_id uuid;
  v_coupon_code text;
  v_discount integer := 0;
  v_shipping integer;
  v_order_id uuid;
  v_order_number text;
  v_email text;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_uid is null then
    raise exception 'MORI_UNAUTHENTICATED' using errcode = 'P0001';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception 'MORI_INVALID_NOTE' using errcode = 'P0001';
  end if;

  -- Free stock held by abandoned orders before checking availability.
  perform public.expire_pending_orders();

  -- 1. Shipping snapshot
  if p_shipping_method = 'home_delivery' then
    select jsonb_build_object(
      'type', 'home_delivery', 'recipient_name', a.recipient_name, 'phone', a.phone,
      'postal_code', a.postal_code, 'city', a.city, 'district', a.district,
      'address_line1', a.address_line1, 'address_line2', a.address_line2)
      into v_shipping_address
      from public.addresses a where a.id = p_address_id and a.user_id = v_uid;
    if v_shipping_address is null then
      raise exception 'MORI_ADDRESS_NOT_FOUND' using errcode = 'P0001';
    end if;
  else
    if p_pickup is null
       or char_length(btrim(coalesce(p_pickup ->> 'recipient_name', ''))) not between 1 and 20
       or coalesce(p_pickup ->> 'phone', '') !~ '^09[0-9]{8}$'
       or char_length(btrim(coalesce(p_pickup ->> 'store_name', ''))) not between 1 and 40 then
      raise exception 'MORI_INVALID_PICKUP' using errcode = 'P0001';
    end if;
    v_shipping_address := jsonb_build_object(
      'type', 'convenience_store',
      'recipient_name', btrim(p_pickup ->> 'recipient_name'),
      'phone', p_pickup ->> 'phone',
      'store_name', btrim(p_pickup ->> 'store_name'));
  end if;

  -- 2. Lock the variants in a fixed order (avoids deadlocks), then price them.
  perform 1 from public.product_variants v
    where v.id in (select i.variant_id from private.parse_items(p_items) i)
    order by v.id for update;

  create temporary table pg_temp.checkout_lines on commit drop as
    select * from private.price_items(p_items);

  select array_agg(variant_id order by variant_id) into v_bad
    from pg_temp.checkout_lines where status <> 'ok';
  if v_bad is not null then
    raise exception 'MORI_OUT_OF_STOCK' using errcode = 'P0001', detail = array_to_string(v_bad, ',');
  end if;

  select sum(unit_price * quantity)::integer into v_subtotal from pg_temp.checkout_lines;

  -- 3. Coupon (row locked so usage limits hold under concurrency)
  if p_coupon_code is not null and btrim(p_coupon_code) <> '' then
    select * into cp from private.evaluate_coupon(p_coupon_code, v_uid, v_subtotal, true);
    if cp.error is not null then
      raise exception '%', cp.error using errcode = 'P0001', detail = coalesce(cp.min_subtotal::text, '');
    end if;
    v_coupon_id := cp.coupon_id;
    v_coupon_code := cp.code;
    v_discount := cp.discount;
  end if;

  v_shipping := private.shipping_fee(p_shipping_method, v_subtotal - v_discount);
  select u.email into v_email from auth.users u where u.id = v_uid;

  -- 4. Order (retry on the rare order-number collision)
  loop
    v_order_number := 'MORI-' || to_char(now() at time zone 'Asia/Taipei', 'YYYYMMDD') || '-'
      || upper(substr(md5(gen_random_uuid()::text), 1, 6));
    begin
      insert into public.orders (
        order_number, user_id, subtotal, discount_total, shipping_fee, total,
        coupon_id, coupon_code, shipping_method, shipping_address, contact_email, customer_note, expires_at)
      values (
        v_order_number, v_uid, v_subtotal, v_discount, v_shipping, v_subtotal - v_discount + v_shipping,
        v_coupon_id, v_coupon_code, p_shipping_method, v_shipping_address, v_email, v_note, now() + interval '30 minutes')
      returning id into v_order_id;
      exit;
    exception when unique_violation then
      -- try another number
    end;
  end loop;

  insert into public.order_items (order_id, product_id, variant_id, product_slug, product_name, variant_name, sku, media, unit_price, quantity, line_total)
  select v_order_id, l.product_id, l.variant_id, l.product_slug, l.product_name, l.variant_name, l.sku, l.media, l.unit_price, l.quantity, l.unit_price * l.quantity
    from pg_temp.checkout_lines l;

  update public.product_variants v
     set stock_quantity = v.stock_quantity - l.quantity
    from pg_temp.checkout_lines l
   where v.id = l.variant_id;

  insert into public.inventory_adjustments (variant_id, delta, reason, order_id, created_by)
  select l.variant_id, -l.quantity, 'order_placed', v_order_id, v_uid from pg_temp.checkout_lines l;

  if v_coupon_id is not null then
    update public.coupons set usage_count = usage_count + 1 where id = v_coupon_id;
  end if;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total', v_subtotal - v_discount + v_shipping);
end;
$$;

-- Decision A1: payment is simulated. Only the order's owner can pay, only while pending and not expired.
create function public.pay_order_simulated(p_order_id uuid, p_succeed boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  o public.orders%rowtype;
begin
  if v_uid is null then
    raise exception 'MORI_UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select * into o from public.orders where id = p_order_id and user_id = v_uid for update;
  if not found then
    raise exception 'MORI_ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if o.status <> 'pending_payment' then
    raise exception 'MORI_ORDER_NOT_PAYABLE' using errcode = 'P0001', detail = o.status::text;
  end if;
  if o.expires_at < now() then
    perform private.release_order(o.id, 'expired');
    return jsonb_build_object('status', 'cancelled', 'expired', true);
  end if;

  if not p_succeed then
    -- A declined payment changes nothing: the order stays pending and can be paid again.
    return jsonb_build_object('status', 'pending_payment', 'declined', true);
  end if;

  update public.orders
     set status = 'paid', payment_reference = 'SIM-' || upper(substr(md5(gen_random_uuid()::text), 1, 12))
   where id = o.id;

  update public.products p
     set sold_count = p.sold_count + s.qty
    from (select product_id, sum(quantity)::integer as qty from public.order_items where order_id = o.id group by product_id) s
   where p.id = s.product_id;

  return jsonb_build_object('status', 'paid');
end;
$$;

create function public.cancel_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'MORI_UNAUTHENTICATED' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.orders where id = p_order_id and (user_id = v_uid or public.is_admin())) then
    raise exception 'MORI_ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform private.release_order(p_order_id, 'customer');
  return jsonb_build_object('status', 'cancelled');
end;
$$;

-- -----------------------------------------------------------------------------
-- Function privileges
-- -----------------------------------------------------------------------------
revoke execute on function
  public.limit_addresses(), public.enforce_order_status_transition(),
  public.expire_pending_orders(), public.quote_checkout(jsonb, public.shipping_method, text),
  public.place_order(jsonb, public.shipping_method, uuid, jsonb, text, text),
  public.pay_order_simulated(uuid, boolean), public.cancel_order(uuid)
from public, anon;

grant execute on function
  public.expire_pending_orders(), public.quote_checkout(jsonb, public.shipping_method, text),
  public.place_order(jsonb, public.shipping_method, uuid, jsonb, text, text),
  public.pay_order_simulated(uuid, boolean), public.cancel_order(uuid)
to authenticated, service_role;

revoke all on all functions in schema private from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Table privileges + RLS
-- -----------------------------------------------------------------------------
grant select, insert, update, delete on table public.addresses to authenticated;
grant select on table public.orders, public.order_items, public.order_status_history to authenticated;
grant select, insert, update, delete on table
  public.addresses, public.coupons, public.orders, public.order_items,
  public.order_status_history, public.inventory_adjustments
to service_role;

alter table public.addresses enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.inventory_adjustments enable row level security;

create policy "addresses_select_own" on public.addresses
  for select to authenticated using (user_id = (select auth.uid()));
create policy "addresses_insert_own" on public.addresses
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "addresses_update_own" on public.addresses
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "addresses_delete_own" on public.addresses
  for delete to authenticated using (user_id = (select auth.uid()));

-- coupons / inventory_adjustments: no member policies (service_role and definer functions only).

create policy "orders_select_own_or_admin" on public.orders
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "order_items_select_own_or_admin" on public.order_items
  for select to authenticated using (
    exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin())))
  );

create policy "order_status_history_select_own_or_admin" on public.order_status_history
  for select to authenticated using (
    exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin())))
  );

-- -----------------------------------------------------------------------------
-- Seed coupons (DATABASE_SCHEMA §10)
-- -----------------------------------------------------------------------------
insert into public.coupons (code, description, discount_type, discount_value, max_discount_amount, min_subtotal, per_user_limit, starts_at, ends_at)
values
  ('WELCOME10', '新會員首購 9 折（最多折 NT$ 200）', 'percentage', 10, 200, 0, 1, null, null),
  ('SAKURA200', '櫻花季滿 NT$ 1,500 折 NT$ 200', 'fixed_amount', 200, null, 1500, 1, null, '2027-04-30 23:59:59+08'),
  ('EXPIRED', '已過期的測試優惠券', 'percentage', 20, null, 0, 1, '2025-01-01 00:00:00+08', '2025-12-31 23:59:59+08')
on conflict (code) do nothing;
