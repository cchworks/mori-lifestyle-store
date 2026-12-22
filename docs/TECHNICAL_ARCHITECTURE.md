# MORI Lifestyle Store — Technical Architecture

> 狀態：Draft v0.1（待確認）｜最後更新：2026-12-21

---

## 1. 架構總覽

```
┌──────────────────────────── Browser ────────────────────────────┐
│  React Client Components                                        │
│   ├─ Zustand        (UI state: cart drawer, guest cart, toasts) │
│   ├─ TanStack Query (client server-state: cart, wishlist, admin)│
│   └─ RHF + Zod      (forms, client-side validation)             │
└───────────────┬─────────────────────────────────┬───────────────┘
                │ RSC payload / Server Actions    │ Stripe Checkout (redirect)
┌───────────────▼──────────── Vercel ─────────────▼───────────────┐
│  Next.js App Router                                             │
│   ├─ proxy / middleware : refresh Supabase session, guard routes│
│   ├─ Server Components  : catalog, PDP, account pages (SSR/ISR) │
│   ├─ Server Actions     : mutations (Zod re-validate → DB)      │
│   └─ Route Handlers     : /api/webhooks/stripe, /auth/callback  │
└───────────────┬─────────────────────────────────▲───────────────┘
                │ supabase-js (user JWT → RLS)    │ webhook (signed)
┌───────────────▼─────────── Supabase ────────────┴───────────────┐
│  Auth │ PostgreSQL (RLS + RPC functions + triggers) │ Storage   │
└─────────────────────────────────────────────────────────────────┘
                                                  ┌──────────────┐
                                                  │ Stripe (test)│
                                                  └──────────────┘
```

### 核心原則
1. **資料庫是最後一道防線**：所有權限由 Postgres RLS 強制；涉及金額 / 庫存的邏輯放在 Postgres function（transaction 保證）。
2. **Server-first**：預設 Server Component；只有需要互動時才 `"use client"`。
3. **永不信任 client**：Server Action 必須用同一份 Zod schema 重新驗證；價格一律從 DB 讀取。
4. **單一真相來源**：DB schema → `supabase gen types` → TypeScript types → Zod schemas 對齊。
5. **Feature-based 結構**：依業務領域組織程式碼，而非依技術層。

---

## 2. 技術選型

| 層 | 技術 | 用途 / 理由 |
|---|---|---|
| Framework | **Next.js（App Router，最新穩定版，初始化時鎖定）** | RSC、Server Actions、ISR、Vercel 原生支援 |
| Language | **TypeScript（strict）** | 型別安全 |
| Styling | **Tailwind CSS v4** | `@theme` design tokens、CSS-first 設定 |
| UI primitives | **Radix UI（透過 shadcn/ui 產生後客製）** ※待確認 | 無障礙（focus trap、aria）由 Radix 處理，外觀完全自訂 |
| Animation | **Framer Motion（`motion` 套件）** | 微互動、layout animation、page transition |
| Client UI state | **Zustand** | 輕量；cart drawer 開關、guest cart（persist）、toast 佇列 |
| Server state | **TanStack Query** | client 端需要快取 / optimistic update 的資料 |
| Forms | **React Hook Form + Zod** | 共用 schema（client + server） |
| Backend | **Supabase**（Postgres、Auth、Storage） | RLS、RPC、managed auth |
| SSR auth | **@supabase/ssr** | cookie-based session，支援 RSC / Server Actions |
| Payment | **Stripe Checkout（test mode）** ※待確認 | PCI 由 Stripe 處理、webhook 範例完整 |
| Unit / Component test | **Vitest + React Testing Library** | 快速、ESM 原生 |
| E2E | **Playwright** | 跨瀏覽器、trace viewer |
| DB test | **pgTAP（Supabase CLI `supabase test db`）** ※建議 | 直接測 RLS 與 DB function |
| API mocking | **MSW** | component test 時 mock 網路 |
| Lint / Format | ESLint（flat config）+ Prettier + `prettier-plugin-tailwindcss` | |
| Git hooks | Husky + lint-staged + commitlint（Conventional Commits） | |
| Package manager | **pnpm** ※待確認 | |
| CI | GitHub Actions | lint / typecheck / test / e2e |
| Deploy | Vercel（Preview per PR + Production） | |
| Monitoring | Vercel Analytics + Speed Insights；Sentry（選配） | |

---

## 3. 前後端責任劃分

| 責任 | 負責層 | 說明 |
|---|---|---|
| 頁面渲染、SEO metadata | Next.js Server Components | 讀取資料直接呼叫 Supabase（以使用者身分，受 RLS 約束） |
| 互動 UI、動畫 | Client Components | 不直接持有敏感邏輯 |
| 表單即時驗證 | Client（RHF + Zod） | 僅為 UX |
| 輸入驗證（權威） | Server Actions（Zod） | 同一份 schema 再驗證一次 |
| 授權（誰能讀寫什麼） | **Postgres RLS** | 不依賴應用層 if 判斷 |
| 路由保護（UX 層） | proxy/middleware + layout 中 `getUser()` | 未登入導向 `/login?next=` |
| 金額計算、庫存鎖定、訂單建立 | **Postgres function `place_order()`** | 單一 transaction、`SELECT ... FOR UPDATE` |
| 訂單狀態轉換規則 | **Postgres function + trigger** | 狀態機在 DB 層強制 |
| 付款確認 | Route Handler `/api/webhooks/stripe` → `service role` 呼叫 `mark_order_paid()` | 唯一使用 secret key 的地方之一 |
| 檔案上傳 | Client 直傳 Supabase Storage（signed / RLS 政策控管） | 不經過 Next.js server，節省頻寬 |
| 圖片最佳化 | `next/image` + Supabase Storage image transform（或 Vercel image optimization） | |
| 衍生資料（評分平均、銷量） | DB trigger 維護 denormalized 欄位 | 避免列表頁 N+1 |

### 3.1 何時用 Server Component / Server Action / TanStack Query？

| 情境 | 作法 |
|---|---|
| 公開目錄、商品頁、分類頁 | **Server Component**，`fetch` 搭配 `revalidateTag` / ISR（例：`revalidate = 300`），admin 更新商品後呼叫 `revalidateTag('product:{slug}')` |
| 會員頁（訂單列表、地址） | Server Component（dynamic，帶 cookie） |
| Mutation（加購、地址 CRUD、admin 編輯） | **Server Action**，回傳 `ActionResult<T>` discriminated union |
| Client 端需要即時快取 / optimistic 的資料（購物車、收藏狀態、admin data table 分頁） | **TanStack Query**，`queryFn` 呼叫 Server Action 或 browser Supabase client，`mutationFn` 呼叫 Server Action |
| 純 UI 狀態（drawer 開關、guest cart、最近瀏覽） | **Zustand**（必要時 `persist` 到 localStorage） |

> 規則：**Zustand 不存 server data 的副本**（guest cart 除外，因為它本身就只存在 client）。

---

## 4. 專案目錄結構

```
mori-lifestyle-store/
├─ .github/workflows/          # ci.yml, e2e.yml
├─ docs/                       # 規劃文件
├─ e2e/                        # Playwright specs + fixtures
│  ├─ fixtures/
│  └─ *.spec.ts
├─ public/                     # 靜態資源（favicon, og 預設圖）
│  └─ illustrations/           # SVG 插畫（Moko 等）
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/              # 版本化 SQL migration（唯一 schema 來源）
│  ├─ tests/                   # pgTAP：RLS 與 function 測試
│  └─ seed.sql                 # 本地 / preview 假資料
├─ src/
│  ├─ app/
│  │  ├─ (shop)/               # 前台：layout 含 header/footer
│  │  │  ├─ page.tsx           # 首頁
│  │  │  ├─ products/[slug]/
│  │  │  ├─ products/
│  │  │  ├─ categories/[slug]/
│  │  │  ├─ collections/[slug]/
│  │  │  ├─ search/
│  │  │  ├─ cart/
│  │  │  └─ (static)/about|faq|shipping|privacy
│  │  ├─ (auth)/login|register|forgot-password|reset-password
│  │  ├─ auth/callback/route.ts
│  │  ├─ checkout/             # 結帳（精簡 layout）
│  │  │  ├─ page.tsx
│  │  │  ├─ success/
│  │  │  └─ cancelled/
│  │  ├─ account/              # 會員中心（需登入）
│  │  │  ├─ orders/[orderNumber]/
│  │  │  ├─ addresses/
│  │  │  ├─ wishlist/
│  │  │  └─ profile/
│  │  ├─ admin/                # 後台（需 admin，否則 notFound()）
│  │  │  ├─ products/[id]/
│  │  │  ├─ categories/
│  │  │  ├─ orders/[id]/
│  │  │  ├─ coupons/
│  │  │  └─ reviews/
│  │  ├─ api/webhooks/stripe/route.ts
│  │  ├─ sitemap.ts · robots.ts
│  │  ├─ not-found.tsx · error.tsx · global-error.tsx
│  │  └─ layout.tsx            # 字體、Providers
│  ├─ features/                # 依業務領域分組（核心）
│  │  ├─ catalog/
│  │  │  ├─ components/        # ProductCard, ProductGrid, FilterPanel…
│  │  │  ├─ queries.ts         # server-only 讀取函式
│  │  │  ├─ schemas.ts         # Zod（search params 等）
│  │  │  └─ utils.ts
│  │  ├─ cart/
│  │  │  ├─ components/
│  │  │  ├─ actions.ts         # "use server"
│  │  │  ├─ hooks.ts           # TanStack Query hooks
│  │  │  ├─ store.ts           # Zustand（guest cart + drawer）
│  │  │  └─ schemas.ts
│  │  ├─ checkout/ · orders/ · auth/ · account/ · wishlist/ · reviews/
│  │  └─ admin/
│  ├─ components/
│  │  ├─ ui/                   # Design system primitives（Button, Input, Dialog…）
│  │  ├─ layout/               # Header, Footer, MobileNav
│  │  └─ illustrations/        # 插畫 React 元件
│  ├─ lib/
│  │  ├─ supabase/
│  │  │  ├─ server.ts          # createServerClient（cookies）
│  │  │  ├─ client.ts          # createBrowserClient
│  │  │  ├─ admin.ts           # service role，import 'server-only'
│  │  │  └─ middleware.ts      # session refresh helper
│  │  ├─ stripe/server.ts      # import 'server-only'
│  │  ├─ env.ts                # Zod 驗證環境變數
│  │  ├─ money.ts              # 金額格式化（integer → 字串）
│  │  ├─ action-result.ts      # ActionResult 型別 + helpers
│  │  ├─ query-client.ts
│  │  └─ utils.ts              # cn() 等
│  ├─ hooks/                   # 跨 feature 的通用 hooks
│  │  (globals.css 位於 app/，Tailwind @theme tokens)
│  ├─ types/database.ts        # supabase gen types 產物（勿手改）
│  └─ proxy.ts (或 middleware.ts，依 Next 版本)
├─ tests/                      # Vitest setup、test utils、MSW handlers
├─ CLAUDE.md
└─ README.md
```

### 4.1 模組邊界規則
- `features/*` 之間 **不互相 import 內部檔案**，需共用時提升到 `components/` 或 `lib/`；例外：可 import 其他 feature 的公開 `index.ts`。
- `lib/supabase/admin.ts`、`lib/stripe/server.ts` 必須 `import 'server-only'`，避免誤打包至 client。
- `queries.ts` 只在 Server Component / Server Action 中使用。
- `app/` 下的 `page.tsx` 保持薄：取資料 + 組合 feature 元件。

---

## 5. 資料流設計

### 5.1 讀取（以商品列表為例）
```
/products?category=stationery&sort=price_asc&page=2
 → page.tsx (RSC) 以 Zod 解析 searchParams（非法值 → 預設值）
 → features/catalog/queries.ts: listProducts(params)
 → supabase (anon/user JWT) → RLS 只回傳 active 商品
 → <ProductGrid> (RSC) + <FilterPanel> (client, 更新 URL via router.replace)
```

### 5.2 Mutation（以加入購物車為例）
```
<AddToCartButton> (client)
 ├─ 未登入（已實作）：useAddToCart() (TanStack mutation)
 │    mutationFn: addToCartAction({ variantId, quantity, currentQuantity })  ← Server Action
 │       → Zod parse → 讀即時庫存（不快取）→ 回傳允許的數量（可能被調降）
 │    onSuccess: Zustand 只寫入 { variantId, quantity } → toast
 │    顯示用的價格 / 小計 / 運費：POST /api/cart/quote（Route Handler，server 計價，no-store）
 └─ 已登入（Phase 3 起）：useAddToCart() (TanStack mutation)
      onMutate: optimistic 更新 ['cart'] cache
      mutationFn: addToCartAction(input)  ← Server Action
         → Zod parse → supabase.rpc('upsert_cart_item') (RLS: user_id = auth.uid())
         → return ActionResult
      onError: rollback + error toast
      onSettled: invalidate ['cart']
```

### 5.3 結帳與付款
```
1. checkout page (RSC) 讀取 cart + addresses
2. 提交 → placeOrderAction({ addressId, couponCode, shippingMethod })
3.   → supabase.rpc('place_order', …)        ← DB transaction:
        鎖定 variant rows (FOR UPDATE) → 檢查庫存/上架 → 計算金額 → 扣庫存
        → 建立 orders(pending_payment) + order_items(快照) → 套用優惠券
4.   → stripe.checkout.sessions.create({ line_items from order_items, metadata.order_id,
        expires_at: now+30m, client_reference_id, idempotencyKey: order_id })
5.   → 更新 orders.stripe_checkout_session_id → redirect(session.url)
6. Stripe → POST /api/webhooks/stripe
     驗證簽章 → INSERT stripe_events(event_id) ON CONFLICT DO NOTHING（重複則直接 200）
     checkout.session.completed → rpc('mark_order_paid')  → 清空購物車
     checkout.session.expired   → rpc('cancel_order')     → 釋放庫存
7. /checkout/success?order=… 輪詢訂單狀態（TanStack Query, refetchInterval 2s, 最多 30s）
```
- **補償機制**：Supabase `pg_cron` 每 10 分鐘取消超過 45 分鐘仍為 `pending_payment` 的訂單（防 webhook 遺失）。※待確認

### 5.4 Guest cart 合併
登入成功後（`/auth/callback` 或登入 Server Action 完成時）client 端偵測 `guestCart` 非空 → 呼叫 `mergeGuestCartAction(items)` → DB function `merge_cart(items jsonb)`（數量相加、上限為庫存與 10）→ 清除 localStorage。

---

## 6. 認證與授權

### 6.1 Auth 流程
- `@supabase/ssr`：server 使用 cookie-based client；proxy/middleware 負責 refresh token。
- **伺服器端判斷身分一律用 `supabase.auth.getUser()`（或 `getClaims()`）**，不使用未驗證的 `getSession()` 結果做授權。
- Email 驗證、密碼重設使用 Supabase 內建 email（開發時用 Inbucket/Mailpit）。
- OAuth（Google）經 `/auth/callback` 交換 code。
- `next` 參數只接受以 `/` 開頭且非 `//` 的路徑。

### 6.2 角色
- `profiles.role`：`customer`（預設）| `admin`。
- 角色變更僅能透過 SQL / service role（不提供 UI 自行升權），RLS 禁止使用者更新自己的 `role` 欄位。
- DB helper：`public.is_admin()`（`security definer`、`stable`），在 RLS policy 中使用。

### 6.3 路由保護（多層）
| 層 | 作法 |
|---|---|
| proxy/middleware | `/account/*`、`/checkout/*` 未登入 → `/login?next=` |
| `admin/layout.tsx` | server 端查 `is_admin`，否則 `notFound()` |
| Server Action | 每個 action 開頭取得 user；admin action 檢查角色 |
| **RLS** | 最終保證 |

---

## 7. 安全性設計

| 威脅 | 對策 |
|---|---|
| 越權存取他人資料（IDOR） | 全表 RLS；以 `auth.uid()` 比對；pgTAP 測試 |
| 竄改價格 / 數量 | 金額只在 `place_order()` 中由 DB 計算；quantity 有 CHECK constraint |
| 超賣（race condition） | `SELECT … FOR UPDATE` + `CHECK (stock_quantity >= 0)` |
| Webhook 偽造 / 重送 | `stripe.webhooks.constructEvent` 驗簽；`stripe_events` 表 idempotency |
| Secret 外洩 | secret key 只在 server-only 模組；`env.ts` 區分 server / client（`NEXT_PUBLIC_` 僅限 publishable 值） |
| XSS | React 預設 escape；商品 Markdown 描述用 `react-markdown`（不啟用 raw HTML）；CSP header |
| CSRF | Server Actions 內建 Origin 檢查；Route Handler 只有 webhook（驗簽） |
| Open redirect | `next` 參數白名單驗證 |
| 檔案上傳濫用 | Storage policy 限制路徑（`{uid}/…`）、MIME、大小；bucket 設定 `allowed_mime_types`、`file_size_limit` |
| 暴力登入 | Supabase Auth 內建 rate limit；可加 CAPTCHA（P2） |
| SQL injection | 只透過 supabase-js query builder / RPC 參數；DB function 不使用動態 SQL |
| Security headers | `next.config` 設定 CSP、`X-Frame-Options: DENY`、`Referrer-Policy`、`Permissions-Policy` |
| 依賴漏洞 | Dependabot + `pnpm audit` in CI |
| `security definer` function 風險 | 一律 `set search_path = ''`，並在函式內驗證 `auth.uid()` |

---

## 8. 錯誤處理與 Logging

- **Server Action 回傳格式**：
  ```ts
  type ActionResult<T> =
    | { ok: true; data: T }
    | { ok: false; error: { code: ErrorCode; message: string; fieldErrors?: Record<string, string[]> } };
  ```
  不對預期內錯誤 throw；非預期錯誤 throw 讓 `error.tsx` 接手。
- DB function 使用自訂 `SQLSTATE` / 錯誤碼（例：`MORI_OUT_OF_STOCK`），在 server 端映射為友善訊息。
- 錯誤 UI：`error.tsx`（區段）、`global-error.tsx`、`not-found.tsx`，皆含 Moko 插畫。
- Logging：server 端集中 `lib/logger.ts`（開發用 console，production 可接 Sentry）；**不記錄個資與 token**。

---

## 9. 效能策略

- 商品 / 分類頁 ISR + tag-based revalidation；首頁 `revalidate = 300`。
- `next/image`（`sizes` 正確設定、首屏圖 `priority`）、AVIF/WebP。
- 字體 `next/font`（self-host、`display: swap`、subset）。
- Framer Motion 使用 `LazyMotion` + `domAnimation` 減少 bundle；動畫元件 client island 化。
- 列表查詢只 select 需要欄位；denormalized `avg_rating`、`review_count`、`sold_count`。
- Postgres index（見 DATABASE_SCHEMA §7）；全文搜尋使用 `tsvector` + `pg_trgm`。
- `@next/bundle-analyzer` 定期檢查。

---

## 10. 測試策略

| 層級 | 工具 | 範圍 | 目標 |
|---|---|---|---|
| Unit | Vitest | `lib/`、`features/*/utils`、Zod schemas、金額計算、狀態轉換 helper | domain logic ≥ 80% |
| Component | Vitest + RTL + MSW | 表單驗證、AddToCart、CartDrawer、FilterPanel 互動 | 關鍵互動元件 |
| DB | pgTAP | 每張表的 RLS（customer A/B、anon、admin）、`place_order` 併發與錯誤、狀態機 | 所有 policy 與 function |
| E2E | Playwright | 1) 瀏覽→加購→結帳→付款（Stripe test, 用 webhook 模擬或 Stripe CLI）2) 註冊/登入/guest cart 合併 3) admin 建立商品→前台可見 4) 越權存取被拒 | Chromium + WebKit（mobile viewport） |
| A11y | `@axe-core/playwright` | 主要頁面 | 0 critical / serious |
| Visual（選配） | Playwright screenshot | design system 元件 | P2 |

- E2E 在 CI 使用 Supabase local（`supabase start`）+ seed；Stripe webhook 以簽名過的測試 payload 直接呼叫 webhook endpoint（避免外部依賴）。

---

## 11. 環境與部署

### 11.1 環境
| 環境 | Supabase | Stripe | 用途 |
|---|---|---|---|
| Local | `supabase start`（Docker） | test mode + Stripe CLI `listen` | 開發 |
| Preview（每個 PR） | 共用 staging project ※待確認 | test mode | Review |
| Production | production project | test mode（作品集） | Demo |

### 11.2 環境變數（Zod 驗證：public 值在 `src/lib/env.ts`，secret 在 `src/lib/env.server.ts`（`server-only`）；目前為使用時才驗證，catalog 仍用 mock 資料，全面改接 Supabase 後改為缺少即 build fail）
```
# public
NEXT_PUBLIC_SITE_URL
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY   # 新版 key（舊稱 anon key）
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
# server-only
SUPABASE_SECRET_KEY                    # 新版 key（舊稱 service_role）
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
```

### 11.3 CI/CD（GitHub Actions）
```
PR:   install → lint → typecheck → vitest → supabase start → db test (pgTAP)
      → build → playwright → upload report
main: 上述 + supabase db push（production migration，需手動核准 environment）
Vercel: Git integration 自動部署 Preview / Production
```

### 11.4 Migration 規則
- Schema 只能透過 `supabase/migrations/*.sql` 變更；禁止在 Dashboard 手改 production。
- 每次 migration 後執行 `pnpm db:types` 重新產生型別並提交。
