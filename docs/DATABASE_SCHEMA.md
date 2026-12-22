# MORI Lifestyle Store — Database Schema

> 狀態：Draft v0.1（待確認）｜最後更新：2026-12-21
> 資料庫：Supabase PostgreSQL｜Schema 來源：`supabase/migrations/`（本文件為設計說明，實作以 migration 為準）

---

## 1. 設計原則

1. **金額以整數儲存**（`integer`，幣別最小單位），避免浮點誤差；幣別統一於 `orders.currency`。
2. **主鍵**：一般表使用 `uuid`（`gen_random_uuid()`）；對外顯示的訂單使用可讀的 `order_number`（例：`MORI-20261221-4F7K`）。
3. **時間**：`timestamptz`，預設 `now()`；可變動資料表都有 `updated_at`（trigger 維護）。
4. **訂單快照**：`order_items` 複製商品名稱、規格、單價、圖片，避免商品修改影響歷史訂單。
5. **軟刪除策略**：商品以 `status = 'archived'` 下架；有關聯訂單者禁止硬刪除（FK `on delete restrict`）。
6. **RLS 全表啟用**；寫入敏感資料（訂單、庫存）只能透過 `security definer` function。
7. **命名**：`snake_case`、表名複數、FK 為 `{entity}_id`。

---

## 2. ER Diagram

```mermaid
erDiagram
    auth_users ||--|| profiles : "1:1"
    profiles ||--o{ addresses : has
    profiles ||--o{ cart_items : has
    profiles ||--o{ wishlist_items : has
    profiles ||--o{ orders : places
    profiles ||--o{ reviews : writes

    categories ||--o{ categories : "parent"
    categories ||--o{ products : contains
    products ||--|{ product_variants : has
    products ||--o{ product_images : has
    product_variants ||--o{ product_images : "optional"
    collections ||--o{ collection_products : has
    products ||--o{ collection_products : in

    product_variants ||--o{ cart_items : in
    products ||--o{ wishlist_items : in
    products ||--o{ reviews : receives

    orders ||--|{ order_items : contains
    orders ||--o{ order_status_history : logs
    product_variants ||--o{ order_items : "snapshot ref"
    coupons ||--o{ orders : "applied to"
    order_items ||--o| reviews : "verifies"

    product_variants ||--o{ inventory_adjustments : logs
```

---

## 3. Enum Types

```sql
create type public.user_role      as enum ('customer', 'admin');
create type public.product_status as enum ('draft', 'active', 'archived');
create type public.order_status   as enum ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.discount_type  as enum ('percentage', 'fixed_amount');
create type public.shipping_method as enum ('home_delivery', 'convenience_store');
create type public.review_status  as enum ('published', 'hidden');
create type public.inventory_reason as enum ('restock', 'manual_correction', 'damaged', 'order_placed', 'order_cancelled', 'order_refunded');
```

---

## 4. 資料表定義

### 4.1 使用者相關

#### `profiles`
| 欄位 | 型別 | 約束 | 說明 |
|---|---|---|---|
| id | uuid | PK, FK → `auth.users.id` on delete cascade | |
| display_name | text | `char_length between 1 and 50` | |
| phone | text | nullable, CHECK `^09[0-9]{8}$` | 台灣手機（選填，結帳時帶入；與 `src/lib/taiwan.ts` 一致） |
| avatar_url | text | nullable | Storage path |
| role | user_role | not null default `'customer'` | 使用者不可自行修改 |
| created_at / updated_at | timestamptz | | |

- Trigger `on_auth_user_created`（`auth.users` after insert）自動建立 profile。
- 使用 column-level privilege 或 trigger 禁止非 admin 更新 `role`。

#### `addresses`
| 欄位 | 型別 | 約束 |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → profiles on delete cascade, not null |
| recipient_name | text | not null, ≤ 50 |
| phone | text | not null, 格式 CHECK（台灣手機 `^09\d{8}$`，※依幣別/地區確認） |
| postal_code | text | not null |
| city / district | text | not null |
| address_line1 | text | not null |
| address_line2 | text | nullable |
| is_default | boolean | default false |
| created_at / updated_at | timestamptz | |

- Partial unique index：`unique (user_id) where is_default`（每人僅一個預設）。
- 每人上限 5 筆（trigger 檢查）。

### 4.2 商品目錄

#### `categories`
| 欄位 | 型別 | 約束 |
|---|---|---|
| id | uuid | PK |
| parent_id | uuid | FK → categories on delete restrict, nullable |
| slug | text | unique, `^[a-z0-9-]+$` |
| name | text | not null |
| description | text | |
| illustration_key | text | 對應前端插畫元件 |
| sort_order | int | default 0 |
| is_active | boolean | default true |
| created_at / updated_at | timestamptz | |

- 最多兩層（trigger：parent 的 parent_id 必須為 null）。

#### `products`
| 欄位 | 型別 | 約束 | 說明 |
|---|---|---|---|
| id | uuid | PK | |
| category_id | uuid | FK → categories on delete restrict, not null | |
| slug | text | unique | |
| name | text | not null, ≤ 120 | |
| short_description | text | ≤ 200 | |
| description | text | | Markdown |
| status | product_status | default `'draft'` | |
| is_featured | boolean | default false | |
| tags | text[] | default `'{}'` | 篩選用 |
| price_min / price_max | integer | trigger 維護 | 由 variants 彙總，列表排序/篩選用 |
| total_stock | integer | trigger 維護 | |
| avg_rating | numeric(2,1) | default 0, trigger 維護 | |
| review_count | integer | default 0, trigger 維護 | |
| sold_count | integer | default 0, 付款後累加 | 熱門排序 |
| search_vector | tsvector | generated（name A、tags B、short_description C） | |
| published_at | timestamptz | | 首次上架時間 |
| created_at / updated_at | timestamptz | | |

#### `product_variants`
| 欄位 | 型別 | 約束 |
|---|---|---|
| id | uuid | PK |
| product_id | uuid | FK → products on delete cascade |
| sku | text | unique, not null |
| name | text | not null（例：`Sakura Pink / M`；單一規格為 `Default`） |
| options | jsonb | 例：`{"color":"Sakura Pink","size":"M"}` |
| price | integer | not null, `> 0` |
| compare_at_price | integer | nullable, `> price` |
| stock_quantity | integer | not null default 0, **`>= 0`** |
| is_default | boolean | default false |
| sort_order | int | default 0 |
| is_active | boolean | default true |
| created_at / updated_at | timestamptz | |

- 每個 product 至少一個 variant（應用層 + admin 表單保證；上架時 trigger 檢查）。
- Partial unique：`unique (product_id) where is_default`。

#### `product_images`
| 欄位 | 型別 | 約束 |
|---|---|---|
| id | uuid | PK |
| product_id | uuid | FK → products on delete cascade |
| variant_id | uuid | （規劃；後台第一階段未建立，圖片只掛在商品上） |
| storage_path | text | not null unique（bucket `product-images`；格式 `{product_id}/{uuid}.{ext}`，CHECK 資料夾必須等於 product_id） |
| alt_text | text | not null，1–120 字（a11y 必填） |
| sort_order | int | default 0 |
| width / height | int | 避免 CLS |
| created_at | timestamptz | |

#### `collections` / `collection_products`（P1）
| collections | 型別 |
|---|---|
| id | uuid PK |
| slug | text unique |
| name, description | text |
| hero_image_path | text |
| theme_color | text（design token 名稱，例：`sakura`） |
| is_active | boolean |
| starts_at / ends_at | timestamptz nullable（季節限定） |

`collection_products(collection_id, product_id, sort_order)`，PK = (collection_id, product_id)。

### 4.3 購物

#### `cart_items`
| 欄位 | 型別 | 約束 |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → profiles on delete cascade |
| variant_id | uuid | FK → product_variants on delete cascade |
| quantity | int | `between 1 and 10` |
| created_at / updated_at | timestamptz | |

- `unique (user_id, variant_id)`。
- **不儲存價格**（價格永遠從 variant 即時讀取）。

#### `wishlist_items`
`(user_id, product_id)` 複合 PK，`created_at`。✅ `20261226100000_wishlist.sql`：FK 到 `profiles` / `products`（皆 on delete cascade）；索引 `(user_id, created_at desc)`、`(product_id)`；`limit_wishlist_items` trigger 每位會員最多 100 件（`MORI_WISHLIST_LIMIT`）。RLS：本人 select / delete；insert 僅限本人且商品為上架中、分類啟用；沒有 update。授權：authenticated `select, insert, delete`，service_role 全部。

### 4.4 訂單與付款

#### `coupons`
| 欄位 | 型別 | 約束 |
|---|---|---|
| id | uuid | PK |
| code | text | unique, 大寫（`citext` 或 CHECK `code = upper(code)`） |
| description | text | |
| discount_type | discount_type | not null |
| discount_value | integer | `> 0`；percentage 時 `<= 100` |
| max_discount_amount | integer | nullable（百分比折扣上限） |
| min_subtotal | integer | default 0 |
| usage_limit | integer | nullable（總次數） |
| usage_count | integer | default 0 |
| per_user_limit | integer | default 1 |
| starts_at / ends_at | timestamptz | |
| is_active | boolean | default true |

#### `orders`
| 欄位 | 型別 | 約束 / 說明 |
|---|---|---|
| id | uuid | PK |
| order_number | text | unique, not null |
| user_id | uuid | FK → profiles on delete restrict |
| status | order_status | default `'pending_payment'` |
| currency | char(3) | default `'TWD'` |
| subtotal | integer | `>= 0` |
| discount_total | integer | default 0, `>= 0` |
| shipping_fee | integer | `>= 0` |
| total | integer | CHECK `total = subtotal - discount_total + shipping_fee` |
| coupon_id | uuid | FK → coupons on delete set null |
| coupon_code | text | 快照 |
| shipping_method | shipping_method | |
| shipping_address | jsonb | **地址快照**（不 FK 到 addresses） |
| contact_email | text | 快照 |
| customer_note | text | ≤ 500 |
| stripe_checkout_session_id | text | unique, nullable |
| stripe_payment_intent_id | text | unique, nullable |
| expires_at | timestamptz | pending_payment 逾時時間 |
| paid_at / shipped_at / delivered_at / cancelled_at / refunded_at | timestamptz | |
| tracking_number | text | admin 填寫 |
| created_at / updated_at | timestamptz | |

#### `order_items`
| 欄位 | 型別 | 說明 |
|---|---|---|
| id | uuid | PK |
| order_id | uuid | FK → orders on delete cascade |
| product_id | uuid | FK → products on delete restrict |
| variant_id | uuid | FK → product_variants on delete restrict |
| product_name | text | 快照 |
| variant_name | text | 快照 |
| sku | text | 快照 |
| image_path | text | 快照 |
| unit_price | integer | 快照, `> 0` |
| quantity | int | `> 0` |
| line_total | integer | CHECK `= unit_price * quantity` |

#### `order_status_history`
| 欄位 | 型別 |
|---|---|
| id | bigint identity PK |
| order_id | uuid FK → orders on delete cascade |
| from_status | order_status nullable |
| to_status | order_status |
| changed_by | uuid FK → profiles nullable（null = system/webhook） |
| note | text |
| created_at | timestamptz |

由 trigger 在 `orders.status` 變更時自動寫入。

#### `stripe_events`（webhook idempotency）
| 欄位 | 型別 |
|---|---|
| id | text PK（Stripe event id） |
| type | text |
| payload | jsonb |
| processed_at | timestamptz |
| created_at | timestamptz |

#### `inventory_adjustments`（庫存稽核）
| 欄位 | 型別 |
|---|---|
| id | bigint identity PK |
| variant_id | uuid FK → product_variants on delete cascade |
| delta | integer（正=入庫、負=出庫） |
| reason | inventory_reason |
| order_id | uuid nullable |
| note | text |
| created_by | uuid nullable |
| created_at | timestamptz |

### 4.5 評論

#### `reviews`
| 欄位 | 型別 | 約束 |
|---|---|---|
| id | uuid | PK |
| product_id | uuid | FK → products on delete cascade |
| user_id | uuid | FK → profiles on delete cascade |
| order_item_id | uuid | FK → order_items, not null（購買驗證） |
| rating | smallint | `between 1 and 5` |
| title | text | ≤ 80 |
| body | text | ≤ 1000 |
| status | review_status | default `'published'` |
| created_at / updated_at | timestamptz | |

- `unique (user_id, product_id)`。
- Insert policy 檢查：`order_item_id` 屬於本人、商品相符、訂單狀態為 `delivered`。
- Trigger 更新 `products.avg_rating`、`review_count`（只計算 published）。

### 4.6 其他（P2）
- `newsletter_subscribers(email citext PK, created_at)`：只允許 anon insert，不允許 select。

---

## 5. Database Functions（RPC）

所有 `security definer` 函式：`set search_path = ''`、使用完整 schema 名稱、函式開頭驗證 `auth.uid()`。

| Function | Security | 呼叫者 | 說明 |
|---|---|---|---|
| `is_admin() returns boolean` | definer, stable | RLS policies | 查 `profiles.role` |
| `upsert_cart_item(p_variant_id, p_quantity)` | invoker | customer | 檢查 variant active、數量 ≤ min(庫存,10) |
| `merge_cart(p_items jsonb)` | invoker | customer | guest cart 合併 |
| `validate_coupon(p_code, p_subtotal)` | definer | customer | 回傳折扣金額或錯誤碼（不暴露 coupons 表） |
| **`place_order(p_address_id, p_shipping_method, p_coupon_code, p_note)`** | definer | customer | 見 §5.1 |
| `mark_order_paid(p_order_id, p_session_id, p_payment_intent_id)` | definer | **service role only** | `pending_payment → paid`、累加 `sold_count`、清空該使用者購物車中已購項目 |
| `cancel_order(p_order_id, p_reason)` | definer | 本人（僅 pending_payment）/ admin / service | 釋放庫存、退回優惠券次數 |
| `admin_update_order_status(p_order_id, p_status, p_note, p_tracking)` | definer | admin | ✅ 依狀態機變更（不可手動標記已付款）；出貨需物流單號；取消與未出貨退款回補庫存；備註寫入狀態紀錄 |
| `admin_set_tracking_number(p_order_id, p_tracking)` | definer | admin | ✅ 修正已出貨 / 已送達訂單的物流單號 |
| `admin_save_coupon(p_coupon_id, p_coupon)` / `admin_delete_coupon(p_coupon_id)` | definer | admin | ✅ 建立 / 更新優惠券；被訂單使用過的不可改代碼、不可刪除；使用上限不低於已使用次數 |
| `admin_list_users(p_query, p_role, p_limit, p_offset)` / `admin_get_user(p_user_id)` | definer | admin | ✅ 會員列表與詳情（讀取 auth.users 的 Email、最後登入；有效訂單數與累計消費） |
| `admin_set_user_role(p_user_id, p_role)` | definer | admin | ✅ 變更角色；不可變更自己（`MORI_CANNOT_CHANGE_SELF`），至少保留一位管理者 |
| `admin_adjust_inventory(p_variant_id, p_reason, p_quantity, p_note)` | definer | admin | ✅ 入庫 +n / 報損 −n / 盤點設為 n；鎖定規格列、不可低於 0；寫入 `inventory_adjustments`（原規劃的 p_delta 改為依原因計算，避免兩位管理者互相覆蓋） |
| `admin_save_category(p_category_id, p_category)` | definer | admin | ✅ 建立 / 更新分類；icon_key、tint 限前台既有的固定集合 |
| `admin_delete_category(p_category_id)` | definer | admin | ✅ 只能刪除沒有商品的分類（`MORI_CATEGORY_HAS_PRODUCTS`） |
| `admin_reorder_categories(p_ids)` | definer | admin | ✅ 依完整 id 清單設定顯示順序 |
| `expire_pending_orders()` | definer | pg_cron | 取消已過 `expires_at` 的訂單 |
| `search_products(p_query, …)` | invoker | anyone | FTS + trigram 模糊比對 |
| `admin_dashboard_stats(p_from, p_to)` | definer | admin | 營收、訂單數、低庫存（已實作為 `admin_dashboard(p_days)`，見 §11 備註） |
| `admin_save_product(p_product_id, p_product, p_variants)` | definer | admin | ✅ 建立 / 更新商品與全部規格（單一 transaction）；庫存變動寫入 `inventory_adjustments` |
| `admin_set_product_status(p_product_id, p_status)` | definer | admin | ✅ 上架需至少一個販售中規格；設定 `published_at` |
| `admin_delete_product(p_product_id)` | definer | admin | ✅ 有訂單時拒絕（`MORI_PRODUCT_HAS_ORDERS`）；回傳圖片路徑供刪除 Storage 檔案 |

### 5.1 `place_order` 邏輯（單一 transaction）
```
1. uid := auth.uid();  若 null → raise 'MORI_UNAUTHENTICATED'
2. 驗證 address 屬於 uid → 建立地址快照 jsonb
3. 讀取 cart_items JOIN product_variants JOIN products
     WHERE user_id = uid
     ORDER BY variant_id            -- 固定鎖定順序，避免 deadlock
     FOR UPDATE OF product_variants
4. 若購物車為空 → 'MORI_CART_EMPTY'
5. 逐項檢查 product.status='active'、variant.is_active、stock >= qty → 否則 'MORI_OUT_OF_STOCK'（附 variant_id）
6. subtotal := Σ price * qty
7. 若有 coupon：鎖定 coupon row (FOR UPDATE)，驗證期限 / min_subtotal / usage_limit / per_user_limit → 計算 discount
8. shipping_fee := 依 shipping_method 與免運門檻計算（設定值存於函式常數或 `store_settings` 表 ※待確認）
9. INSERT orders（expires_at = now() + 30 min）
10. INSERT order_items（快照）
11. UPDATE product_variants SET stock_quantity = stock_quantity - qty
12. INSERT inventory_adjustments（reason='order_placed'）
13. coupon.usage_count += 1
14. RETURN order_id, order_number, total
```
- 購物車 **在付款成功後才清空**（付款取消時使用者購物車仍在）。

### 5.2 狀態機（trigger `enforce_order_status_transition`）
| from \ to | paid | processing | shipped | delivered | cancelled | refunded |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| pending_payment | ✅ | | | | ✅ | |
| paid | | ✅ | | | | ✅ |
| processing | | | ✅ | | | ✅ |
| shipped | | | | ✅ | | |
| delivered | | | | | | ✅（2026/12/22 確認：不自動回補庫存） |
| cancelled / refunded | — 終態 — | | | | | |

---

## 6. Row Level Security Policies

`anon` = 未登入、`authenticated` = 已登入，`admin` = `is_admin()` 為 true。

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | 本人 / admin | — (trigger) | 本人（不含 role） | — |
| addresses | 本人 | 本人 | 本人 | 本人 |
| categories | `is_active` 或 admin | admin | admin | admin |
| products | `status='active'` 或 admin | admin | admin | admin（無訂單時） |
| product_variants | 所屬 product active 且 `is_active`，或 admin | admin | admin | admin |
| product_images | 所屬 product active 或 admin | admin | admin | admin |
| collections / collection_products | active 或 admin | admin | admin | admin |
| cart_items | 本人 | 本人 | 本人 | 本人 |
| wishlist_items | 本人 | 本人 | — | 本人 |
| coupons | admin（客戶經 `validate_coupon` RPC） | admin | admin | admin |
| orders | 本人 / admin | ❌（僅 `place_order`） | ❌（僅 RPC） | ❌ |
| order_items | 所屬訂單為本人 / admin | ❌ | ❌ | ❌ |
| order_status_history | 所屬訂單為本人 / admin | ❌ (trigger) | ❌ | ❌ |
| reviews | `published` 或本人 或 admin | 本人 + 購買驗證 | 本人（rating/title/body）；admin（status） | 本人 / admin |
| stripe_events | ❌ | ❌（service role 繞過 RLS） | ❌ | ❌ |
| inventory_adjustments | admin | ❌（RPC） | ❌ | ❌ |

範例：
```sql
alter table public.orders enable row level security;

create policy "orders_select_own_or_admin"
  on public.orders for select
  to authenticated
  using ( user_id = (select auth.uid()) or (select public.is_admin()) );
```
> 使用 `(select auth.uid())` 包裝以讓 planner 快取，提升效能（Supabase 建議做法）。

---

## 7. Indexes

```sql
-- catalog
create index on public.products (category_id) where status = 'active';
create index on public.products (status, published_at desc);
create index on public.products (status, price_min);
create index on public.products (status, sold_count desc);
create index on public.products using gin (search_vector);
create index on public.products using gin (name gin_trgm_ops);   -- pg_trgm 模糊搜尋
create index on public.products using gin (tags);
create index on public.product_variants (product_id);
create index on public.product_images (product_id, sort_order);
create index on public.categories (parent_id);

-- user data（RLS 欄位必建 index）
create index on public.addresses (user_id);
create index on public.cart_items (user_id);
create index on public.orders (user_id, created_at desc);
create index on public.orders (status, created_at desc);
create index on public.orders (expires_at) where status = 'pending_payment';
create index on public.order_items (order_id);
create index on public.reviews (product_id, created_at desc) where status = 'published';
```

---

## 8. Storage Buckets

| Bucket | Public | 路徑規則 | 讀取 | 寫入 | 限制 |
|---|---|---|---|---|---|
| `product-images` | ✅ public | `{product_id}/{uuid}.{ext}` | 所有人 | admin | 5MB；jpeg/png/webp/avif |
| `avatars` | ✅ public | `{user_id}/{uuid}.{ext}` | 所有人 | 本人（`(storage.foldername(name))[1] = auth.uid()::text`） | 2MB；jpeg/png/webp |

---

## 9. Triggers 一覽

| Trigger | Table | 作用 |
|---|---|---|
| `set_updated_at` | 所有含 `updated_at` 的表 | 自動更新時間 |
| `on_auth_user_created` | auth.users | 建立 profile |
| `protect_profile_role` | profiles | 非 admin 不可改 role |
| `sync_product_aggregates` | product_variants | 更新 `price_min/max`、`total_stock` |
| `sync_review_stats` | reviews | 更新 `avg_rating`、`review_count` |
| `enforce_order_status_transition` | orders | 狀態機 + 時間戳 + 寫入 history |
| `enforce_category_depth` | categories | 最多兩層 |
| `limit_addresses` | addresses | 每人最多 5 筆 |

---

## 10. Seed 資料計畫

- 2 個測試帳號：`demo@mori.test`（customer）、`admin@mori.test`（admin），密碼寫在 README（僅 demo 環境）。
- 8 個分類（與 `src/features/catalog/mock-data.ts` 一致）：筆記本・手帳、貼紙・紙膠帶、原子筆・書寫、香氛・蠟燭、馬克杯・餐具、居家收納、帆布袋・小包、療癒小物。商品名稱與描述皆為繁體中文。
- 約 60 件商品，每件 1–4 個 variant、2–4 張圖。
- 3 個 collection、3 張 coupon（`WELCOME10`、`SAKURA200`、已過期的 `EXPIRED`）。
- 數筆各狀態訂單與評論（供 admin dashboard 與評論展示）。

---

## 11. Migration 順序（規劃）

> **核心階段 ④ 實作備註（與上方設計的差異，以 migration 為準）**
> - `categories` 新增 `name_jp`、`icon_key`、`tint`；`products` 新增 `tint`、`art`（jsonb，代替尚未建立的 product_images）、`features`、`specs`、`option_name`、`featured_rank`（1 = 首頁主打，其後為精選）、`tags`（`new` / `bestseller`）。price_min / price_max / total_stock 不建欄位，由應用程式從 variants 推導（`utils/derive.ts`）。
> - `orders`：`shipping_method`（`home_delivery` 80 / `convenience_store` 60，商品小計扣除折扣後滿 NT$ 1,200 免運）、`shipping_address` jsonb 快照（超商取貨只記門市名稱）、`payment_reference`（模擬付款序號 `SIM-…`）、`expires_at`（下單後 30 分鐘）。
> - `order_items` 快照 `product_slug`、`product_name`、`variant_name`、`sku`、`media`（tint + art）。
> - RPC：`quote_checkout`、`place_order`、`pay_order_simulated`、`cancel_order`、`expire_pending_orders`；內部 helper 放在 schema `private`。逾時訂單在下一次讀取 / 付款 / 下單時取消並回補庫存（尚無 pg_cron）。
> - 錯誤以 `MORI_*` 訊息（errcode P0001）回傳，前端對應繁中文案（`features/checkout/errors.ts`）。
>
> **後台第一階段（Dashboard + 商品管理）實作備註** — `20261223100000_admin_products.sql`
> - `product_images`（無 `variant_id`）：anon / authenticated 只能讀「商品與分類皆上架」的圖片，admin 可讀寫全部；storage_path 有格式與資料夾 CHECK。
> - Storage bucket `product-images`：public、5MB、jpeg/png/webp/avif；`storage.objects` 寫入 / 刪除只限 admin。
> - `private.assert_admin()`（raise `MORI_FORBIDDEN`）由所有 admin RPC 呼叫；admin RPC 對 public / anon revoke execute。
> - `admin_dashboard(p_days)`（7–90 天）：今日 / 本月營收（以 `paid_at`、台灣時間計，含 paid / processing / shipped / delivered）、待出貨、待付款、會員數、商品狀態、每日序列、低庫存（≤ 5）、最新訂單、熱銷商品。
> - `admin_save_product` 對應錯誤：`MORI_SLUG_TAKEN`、`MORI_SKU_TAKEN`、`MORI_INVALID_VARIANTS`、`MORI_INVALID_PRODUCT`、`MORI_CATEGORY_NOT_FOUND`、`MORI_PRODUCT_NOT_FOUND`。曾被訂購的規格從清單移除時改為停用，否則刪除。
> - 線上驗證：`npm run db:verify-admin`（第一階段 36 項）。
>
> **後台第二階段（分類＋庫存管理）實作備註** — `20261223200000_admin_categories_inventory.sql`
> - 不新增資料表或欄位。分類只能透過 `admin_save_category` / `admin_delete_category` / `admin_reorder_categories` 寫入；停用分類時，其中的商品也會因既有 RLS 從前台隱藏。
> - `inventory_adjustments`：新增 admin 讀取（select grant＋RLS policy）與 `created_at` 索引；任何人（含 admin）都不能直接寫入，只能透過 RPC。管理者可選的原因只有 restock / damaged / manual_correction，order_* 保留給訂單函式。
> - 新錯誤碼：`MORI_INVALID_CATEGORY`、`MORI_CATEGORY_HAS_PRODUCTS`、`MORI_INVALID_ADJUSTMENT`、`MORI_STOCK_NEGATIVE`、`MORI_NO_CHANGE`、`MORI_VARIANT_NOT_FOUND`。
> - 線上驗證：`npm run db:verify-admin` 擴充為 60 項（暫時分類與商品會刪除，分類順序會還原）。
>
> **後台第三階段（訂單管理）實作備註** — `20261224100000_admin_orders.sql`
> - 不新增資料表或欄位；新增索引 `orders_status_created_idx`。
> - `admin_update_order_status`：鎖定訂單列後檢查管理者可用的轉換（待付款→已取消、已付款→處理中/已退款、處理中→已出貨/已退款、已出貨→已送達、已送達→已退款）；既有 trigger 仍會再檢查。取消沿用 `private.release_order`（`cancel_reason = admin`）；已付款 / 處理中退款回補庫存（`order_refunded`），已送達退款不回補（退貨入庫由管理者手動入庫）；所有退款都扣回 `sold_count`，優惠券使用次數不退回。
> - `admin_save_product` 改為 `create or replace`：既有規格未帶 `stock_quantity` 時保留目前庫存（商品頁庫存改唯讀，避免覆蓋庫存管理的異動）。
> - 新錯誤碼：`MORI_TRACKING_REQUIRED`、`MORI_INVALID_NOTE`（`MORI_INVALID_TRANSITION`、`MORI_ORDER_NOT_FOUND` 沿用）。
> - 線上驗證：`npm run db:verify-admin` 擴充為 84 項。
>
> **後台第四階段（優惠券＋會員管理）實作備註** — `20261225100000_admin_coupons_users.sql`
> - 不新增資料表或欄位。`coupons` 新增 admin 讀取（select grant＋`coupons_select_admin` policy），寫入只能透過 RPC；顧客仍只能經 `quote_checkout` / `place_order` 使用優惠碼。
> - 會員 Email 存在 `auth.users`，Data API 無法讀取，因此以 admin 限定的 definer 函式讀取；搜尋字串中的 % _ 會跳脫。停用 / 封鎖帳號需要 Secret Key（Auth Admin API），依規則不在網站中實作。
> - 新錯誤碼：`MORI_COUPON_NOT_FOUND`、`MORI_COUPON_CODE_TAKEN`、`MORI_COUPON_IN_USE`、`MORI_COUPON_LIMIT_TOO_LOW`、`MORI_INVALID_COUPON`、`MORI_CANNOT_CHANGE_SELF`、`MORI_USER_NOT_FOUND`、`MORI_LAST_ADMIN`。
> - 線上驗證：`npm run db:verify-admin` 擴充為 107 項。

```
0001_extensions.sql          -- pgcrypto, pg_trgm, citext, pg_cron
0002_enums.sql
0003_profiles_auth.sql       -- profiles, trigger, is_admin()  ✅ 已套用：20261221120000_profiles_auth.sql（含 user_role enum、set_updated_at）＋ 20261221150000_profiles_service_role_grants.sql（新專案不再自動授權，需明確 grant 給 service_role）
0004_catalog.sql             -- categories, products, variants, images, collections  ✅ 已套用（核心階段 ④）：20261222100000_catalog.sql（categories / products / product_variants；images、collections 尚未建立）＋ 20261222100100_catalog_seed.sql（由 scripts/generate-catalog-seed.mjs 從 mock-data.ts 產生，UUID 為固定值）
0005_shopping.sql            -- addresses, cart_items, wishlist_items  ◐ 部分：addresses 已在 20261222100200 建立；wishlist_items 於 20261226100000_wishlist.sql 建立；cart_items 延後（決策：購物車暫留瀏覽器）
0006_orders.sql              -- coupons, orders, order_items, history, stripe_events, inventory  ✅ 已套用：20261222100200_orders_checkout.sql（含 RPC 與 RLS；stripe_events 延後，付款為模擬 A1）
0007_reviews.sql
0008_functions.sql           -- RPCs
0009_rls_policies.sql
0010_storage.sql             -- buckets + policies  ◐ product-images 已在 20261223100000_admin_products.sql 建立（含 product_images、admin RPC）；avatars 未建立
0011_cron.sql                -- expire_pending_orders 排程
```
