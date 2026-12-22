-- =============================================================================
-- Catalog (DATABASE_SCHEMA §4.2): categories, products, product_variants
--
-- Price and stock live on variants. Display fields that stand in for photos
-- until product_images exist (tint, art) are plain columns.
-- Product aggregates (price_min, total_stock, …) are derived in the app from
-- the variants (src/features/catalog/utils/derive.ts) instead of triggers.
--
-- Reads: anyone, but only active rows. Writes: service_role only (no admin UI yet).
-- New tables get no privileges by default on this project → explicit grants.
-- =============================================================================

create type public.product_status as enum ('draft', 'active', 'archived');

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null check (char_length(name) between 1 and 40),
  name_jp     text not null default '',
  icon_key    text not null,
  tint        text not null,
  description text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid not null references public.categories (id) on delete restrict,
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name              text not null check (char_length(name) between 1 and 120),
  short_description text check (char_length(short_description) <= 200),
  description       text,
  status            public.product_status not null default 'draft',
  tags              text[] not null default '{}',
  option_name       text,
  tint              text not null,
  art               jsonb not null,
  features          text[] not null default '{}',
  specs             jsonb not null default '[]'::jsonb,
  featured_rank     smallint,
  avg_rating        numeric(2, 1) not null default 0 check (avg_rating between 0 and 5),
  review_count      integer not null default 0 check (review_count >= 0),
  sold_count        integer not null default 0 check (sold_count >= 0),
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on column public.products.tags is 'Merchandising flags: new, bestseller';
comment on column public.products.featured_rank is 'Home page: lowest rank is the spotlight, the next ones are picks';

create index products_category_active_idx on public.products (category_id) where status = 'active';

create table public.product_variants (
  id               uuid primary key default gen_random_uuid(),
  product_id       uuid not null references public.products (id) on delete cascade,
  sku              text not null unique,
  name             text not null check (char_length(name) between 1 and 60),
  price            integer not null check (price > 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price > price),
  stock_quantity   integer not null default 0 check (stock_quantity >= 0),
  is_default       boolean not null default false,
  sort_order       integer not null default 0,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index product_variants_product_idx on public.product_variants (product_id);
create unique index product_variants_one_default on public.product_variants (product_id) where is_default;

create trigger set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Privileges + RLS
-- -----------------------------------------------------------------------------
grant select on table public.categories, public.products, public.product_variants to anon, authenticated;
grant select, insert, update, delete on table public.categories, public.products, public.product_variants to service_role;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;

-- Separate anon / authenticated policies: is_admin() is not executable by anon.
create policy "categories_select_active_anon" on public.categories
  for select to anon using (is_active);
create policy "categories_select_active_or_admin" on public.categories
  for select to authenticated using (is_active or (select public.is_admin()));

create policy "products_select_active_anon" on public.products
  for select to anon using (
    status = 'active'
    and exists (select 1 from public.categories c where c.id = category_id and c.is_active)
  );
create policy "products_select_active_or_admin" on public.products
  for select to authenticated using (
    (status = 'active' and exists (select 1 from public.categories c where c.id = category_id and c.is_active))
    or (select public.is_admin())
  );

create policy "variants_select_active_anon" on public.product_variants
  for select to anon using (
    is_active and exists (select 1 from public.products p where p.id = product_id and p.status = 'active')
  );
create policy "variants_select_active_or_admin" on public.product_variants
  for select to authenticated using (
    (is_active and exists (select 1 from public.products p where p.id = product_id and p.status = 'active'))
    or (select public.is_admin())
  );
