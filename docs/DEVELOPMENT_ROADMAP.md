# MORI Lifestyle Store — Development Roadmap

> 狀態：Draft v0.1（待確認）｜最後更新：2026-12-21
> 每個 Phase 完成時必須通過該 Phase 的 **驗收條件** 與 §4 的 **通用 Definition of Done**，才能進入下一階段。

---

## 1. 總覽

| Phase | 名稱 | 主要產出 | 預估（全職天數） | 依賴 |
|---|---|---|---|---|
| 0 | Planning | 本組規劃文件、技術決策確認 | 1–2 | — |
| 1 | Foundation | 專案骨架、工具鏈、CI、Supabase local | 2–3 | 0 |
| 2 | Design System | Tokens、UI 元件、插畫、Layout shell | 4–5 | 1 |
| 3 | Database & Auth | Migrations、RLS、seed、註冊登入 | 4–5 | 1 |
| 4 | Catalog | 首頁、列表、篩選、搜尋、PDP | 5–6 | 2, 3 |
| 5 | Cart & Wishlist | Guest / 雲端購物車、合併、收藏 | 3–4 | 4 |
| 6 | Checkout & Orders | `place_order`、Stripe、webhook、訂單狀態 | 5–6 | 5 |
| 7 | Account Center | 訂單、地址、個人資料、評論 | 3–4 | 6 |
| 8 | Admin | 商品 / 分類 / 訂單 / 優惠券 / 評論管理、Dashboard | 6–7 | 6 |
| 9 | Polish | 動畫、a11y、效能、SEO、靜態頁 | 3–4 | 4–8 |
| 10 | Launch | 測試補強、production 部署、README、作品集素材 | 2–3 | 9 |
| | **合計** | | **約 38–49 天** | |

> **2026/12/21 開發順序調整（依使用者指示）：** 核心電商功能分四個階段實作——
> ① 商品（列表、詳情、分類篩選、搜尋、排序、分頁）→ ② 購物車 → ③ 會員（註冊、登入、登出、個人資料）→ ④ 結帳（收件資訊、優惠券、建立訂單、訂單紀錄）。
> ①② 透過 `features/catalog/queries.ts`（server-only、`use cache`）讀取 mock 資料；③ 開始前接上 Supabase，查詢函式介面不變。
> 金額與庫存一律在 server 端計算與驗證（接上 Supabase 後移入 DB function）。
>
> **2026/12/22 核心階段 ④ 完成：** 商品目錄改讀 Supabase（Tokyo 專案 `tcwnvjaimihnlmxoxwzl`）；結帳採模擬付款（A1），金額 / 折扣 / 運費 / 庫存全部在 `quote_checkout`、`place_order` 內計算。使用者決定：購物車**暫留瀏覽器**（`cart_items` 與登入合併延後）；配送 **宅配 NT$ 80、超商取貨 NT$ 60**（只記錄門市名稱），滿 NT$ 1,200 免運。線上驗證 `npm run db:verify-orders`（26 項）。
>
> **2026/12/22 後台第一階段（Dashboard + 商品管理）完成：** 依使用者指示，Admin 先做 Dashboard 與商品管理，確認後再做分類、庫存、訂單、優惠券、會員管理。`/admin/*` 在 Proxy 對非 admin 回 404（不是導向登入），頁面（`requireAdmin`）、Server Action（`getAdminUser`）、DB function（`private.assert_admin`）與 RLS / Storage policy 再各自檢查。商品圖片由瀏覽器直接上傳 Supabase Storage（bucket policy 限 admin），再由 Server Action 寫入 `product_images`。第一位 admin 以 `npm run admin:grant -- <email>` 指定。線上驗證 `npm run db:verify-admin`（36 項）。
>
> **2026/12/22 後台第二階段（分類＋庫存管理）完成：** 分類可新增 / 編輯 / 停用 / 刪除（無商品時）/ 調整順序；庫存列表（低庫存、售完篩選）、入庫 / 報損 / 盤點，以及可依規格、原因篩選的異動紀錄。剩餘：③ 訂單管理（狀態轉換）、④ 優惠券＋會員管理。線上驗證擴充為 60 項。

> **2026/12/22 後台第三階段（訂單管理）完成：** 訂單列表（搜尋訂單編號 / Email / 收件人、狀態與「待出貨」篩選、分頁）、詳情、依狀態機只顯示合法下一步（出貨需物流單號、可修正單號）、取消與退款。使用者決定：已送達後退款**不自動回補庫存**；商品頁既有規格的庫存改為唯讀。顧客訂單頁顯示物流單號與中文取消原因。線上驗證擴充為 84 項。剩餘：④ 優惠券＋會員管理。

> **2026/12/22 後台第四階段（優惠券＋會員管理）完成，後台 7 項功能全部完成：** 優惠券列表（搜尋、狀態篩選）、新增 / 編輯（台灣時間的期間）、停用、刪除（未使用者）；會員列表（名稱 / Email / 手機搜尋、角色篩選、有效訂單與累計消費）、會員詳情與最近訂單、設定 / 取消管理者（不可變更自己）。前台頁首對管理者顯示「後台管理」入口。線上驗證擴充為 107 項。

> **2026/12/22 全站 Code Review 與 E2E：** 依使用者指示進行完整 Code Review。修正：收藏改為會員帳號制（`wishlist_items`，未登入先導向登入、登入後自動完成，新增 `/account/wishlist`）；補上品牌故事、運送與退換貨、常見問題、隱私權政策頁，修正冬日系列等失效連結；新增 `robots.txt`、`sitemap.xml`、商品 OG 圖片與 JSON-LD 網址；安全性標頭（防 clickjacking 等）；`global-error.tsx`；新增預設地址時不再先清掉舊預設；會員訂單頁只顯示本人訂單。新增 Playwright E2E（`npm run test:e2e`）。

> 開發原則：**垂直切片（vertical slice）**——每個 Phase 都包含 DB、server、UI、測試，而非先做完全部後端再做前端。

---

## 2. 各階段詳細內容

### Phase 0 — Planning ✅（目前階段）
**任務**
- [x] PRD、技術架構、DB Schema、Design System、Roadmap、CLAUDE.md
- [ ] 使用者確認 §5 待確認技術決策
- [ ] 依決策結果更新文件為 v1.0

**驗收條件**
- 所有 P0 功能都有 ID 與驗收條件。
- 所有待確認決策都有結論並記錄於文件。

---

### Phase 1 — Foundation
**任務**
- 初始化 Next.js（App Router、TS strict、Tailwind v4、`src/` 目錄）、pnpm、Node LTS 版本鎖定（`.nvmrc` / `engines`）
- ESLint（flat config）、Prettier（+ tailwind plugin）、Husky + lint-staged + commitlint
- 安裝核心依賴：Supabase（`@supabase/supabase-js`、`@supabase/ssr`）、Zustand、TanStack Query、RHF、Zod、Framer Motion（`motion`）
- `src/lib/env.ts`（Zod 驗證環境變數）、`.env.example`
- Supabase CLI init、`supabase start` 可運作、`pnpm db:types` script
- Vitest + RTL + MSW 設定；Playwright 設定（含一個 smoke test）
- GitHub Actions CI：lint → typecheck → unit test → build
- Vercel 專案連結，Preview deploy 可運作
- 安全 headers 初版（`next.config`）

**驗收條件**
- [ ] `pnpm dev` 啟動成功，首頁顯示 placeholder
- [ ] `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm test:e2e` 全部通過
- [ ] 缺少必要環境變數時，`pnpm build` 失敗並列出缺少的變數名稱
- [ ] 開 PR 時 CI 自動執行且全綠；Vercel 產生 Preview URL
- [ ] commit message 不符合 Conventional Commits 時被 hook 擋下

---

### Phase 2 — Design System
**任務**
- `globals.css` `@theme`：色彩（含完整色階）、字體、radius、shadow、motion tokens
- `next/font` 載入 Noto Sans TC（內文與中文標題）、Nunito（英數標題）
- §7.1 基礎元件 + §7.2 複合元件（Dialog、Drawer、Toast、Tabs、Accordion…）
- Moko SVG 元件（至少 `happy`、`confused`、`lost`、`wave`）、分類插畫 placeholder
- Layout shell：Header（desktop / mobile）、Footer、MobileNav、SkipLink
- `/styleguide` 頁面（僅 development 環境可見）展示所有元件與狀態 ※或 Storybook，待確認
- 元件測試：Button、Input + FormField、QuantityStepper、Dialog focus 管理

**驗收條件**
- [ ] 所有元件在 `/styleguide` 呈現所有 variant 與狀態（hover / focus / disabled / loading / error）
- [ ] axe 檢測 `/styleguide` 0 critical / serious
- [ ] 色彩組合對比表通過 AA（附對比檢查結果）
- [ ] 開啟 OS「減少動態效果」時，動畫降級
- [ ] Header 在 320px、768px、1280px 正常；mobile 選單可用鍵盤開關且 focus trap 正確
- [ ] 元件中無 hard-coded 色碼（只用 token）— 以 lint rule 或 grep 檢查

---

### Phase 3 — Database & Auth
**任務**
- Migrations 0001–0005、0009（catalog / user 相關 RLS）、0010（storage）
- `is_admin()`、profile trigger、role 保護 trigger
- Seed：分類、商品、variants、圖片、demo / admin 帳號
- pgTAP 測試：profiles、addresses、catalog RLS
- `lib/supabase/{server,client,admin,middleware}.ts`、proxy/middleware session refresh
- 頁面：`/login`、`/register`、`/forgot-password`、`/reset-password`、`/auth/callback`
- Auth Zod schemas（共用 client / server）
- 路由保護：`/account/*`、`/checkout`、`/admin/*`

**驗收條件**
- [ ] `supabase db reset` 從零建立 schema + seed 無錯誤
- [ ] `supabase test db` 全數通過，至少涵蓋：anon 看不到 draft 商品、使用者 A 讀不到 B 的地址、customer 無法更新自己的 role
- [ ] 註冊 → 收到驗證信（local Mailpit）→ 驗證 → 登入 → 登出，E2E 通過
- [ ] 未登入造訪 `/account` 被導向 `/login?next=/account`，登入後回到原頁
- [ ] `?next=https://evil.com` 與 `?next=//evil.com` 被忽略
- [ ] customer 造訪 `/admin` 得到 404
- [ ] `src/types/database.ts` 由 CLI 產生且已提交

---

### Phase 4 — Catalog
**任務**
- 首頁（Hero、分類、精選商品、系列）
- `/products`、`/categories/[slug]`：篩選、排序、分頁（URL state + Zod 解析）
- `/search` + `search_products` RPC（FTS + trigram）；SearchBox autocomplete（P1）
- `/products/[slug]` PDP：gallery、VariantSelector、庫存狀態、相關商品
- ISR + `revalidateTag` 策略
- SEO：`generateMetadata`、OG image、JSON-LD（Product、BreadcrumbList）、`sitemap.ts`、`robots.ts`
- `not-found.tsx`（Moko lost）

**驗收條件**
- [ ] 篩選 / 排序 / 分頁組合寫入 URL，重新整理與上一頁後狀態一致
- [ ] 非法 search params（`?page=-1&sort=hack`）退回預設值，不報錯
- [ ] 搜尋「sakra」（錯字）仍可找到 Sakura 系列商品
- [ ] 切換 variant 時價格、庫存、圖片連動；售完 variant 按鈕 disabled
- [ ] 不存在 / draft 商品 slug 回 404
- [ ] Lighthouse（mobile）首頁與 PDP：Performance ≥ 90、Accessibility ≥ 95、SEO ≥ 95
- [ ] Rich Results Test 可解析 Product schema
- [ ] Unit test：search params schema、價格格式化；Component test：VariantSelector、FilterPanel

---

### Phase 5 — Cart & Wishlist
**任務**
- Migration：`cart_items`、`wishlist_items` RLS 與 `upsert_cart_item`、`merge_cart`
- Zustand store：`guestCart`（persist）、`cartDrawerOpen`
- TanStack Query hooks：`useCart`、`useAddToCart`、`useUpdateCartItem`、`useRemoveCartItem`（optimistic）
- CartDrawer、`/cart` 頁、FreeShippingProgress
- 登入後合併 guest cart
- AddToCart 飛行動畫、購物車 badge 彈跳
- Wishlist：按鈕（未登入導向登入後自動完成）、`/account/wishlist`

**驗收條件**
- [ ] Guest 加入 3 件 → 登入 → 購物車有 3 件且寫入 DB、localStorage 已清除
- [ ] 合併時同 variant 數量相加，超過庫存時取上限並提示
- [x] 數量不可超過 min(庫存, 10)；server 端也拒絕（直接呼叫 action 測試）
- [ ] 網路錯誤時 optimistic update 回滾並顯示 toast（MSW 模擬）
- [x] 商品被下架後，購物車該項目標示「已下架」並阻止結帳
- [ ] E2E：加購、改數量、移除、合併流程通過

---

### Phase 6 — Checkout & Orders
**任務**
- Migration 0006–0008：coupons、orders、order_items、history、stripe_events、inventory_adjustments、RPC（`place_order`、`mark_order_paid`、`cancel_order`、`validate_coupon`）、狀態機 trigger、0011 pg_cron
- `/checkout`：地址選擇 / 新增（RHF + Zod）、配送方式、優惠券、訂單摘要
- `placeOrderAction` → Stripe Checkout Session → redirect
- `/api/webhooks/stripe`：驗簽、idempotency、`completed` / `expired` 處理
- `/checkout/success`（輪詢狀態 + confetti）、`/checkout/cancelled`（可重新付款）
- 錯誤碼映射（`MORI_OUT_OF_STOCK` 等）
- pgTAP：`place_order` 正常 / 空車 / 庫存不足 / 優惠券各錯誤 / 狀態機非法轉換
- 併發測試：兩個 session 同時購買最後一件

**驗收條件**
- [ ] 使用 Stripe test card 完整付款，訂單變為 `paid`、庫存正確扣減、購物車清空
- [x] 修改前端送出的任何金額欄位對最終訂單金額無影響（action 不接受金額參數）
- [x] 併發購買最後一件：恰好一筆成功，另一筆收到「庫存不足」（`db:verify-orders`）
- [ ] 同一 webhook event 送 3 次，`order_status_history` 只有一筆 `paid` 紀錄
- [ ] 偽造簽章的 webhook 回 400 且無任何 DB 變更
- [ ] Checkout session 過期 → 訂單 `cancelled`、庫存回補、優惠券次數回補
- [x] 優惠券：過期、未達門檻、超過使用次數皆有正確錯誤訊息
- [ ] E2E：完整購買流程（webhook 以簽名測試 payload 觸發）通過

---

### Phase 7 — Account Center
**任務**
- `/account`（總覽）、`/account/orders`、`/account/orders/[orderNumber]`（OrderStatusTimeline）
- `/account/addresses` CRUD（上限 5、預設地址）
- `/account/profile`：顯示名稱、頭像上傳（Storage policy）
- 取消 `pending_payment` 訂單
- 評論：`reviews` migration、RLS 購買驗證、`sync_review_stats` trigger、ReviewForm / ReviewList

**驗收條件**
- [x] 使用者 A 以 URL 存取 B 的訂單 → 找不到訂單（RLS 回傳空）
- [ ] 第 6 筆地址被拒絕並顯示訊息；設定新預設地址時舊預設自動取消
- [ ] 頭像上傳 > 2MB 或非圖片被拒；無法上傳到他人的資料夾路徑
- [ ] 只有 `delivered` 訂單中的商品可評論；同商品不可重複評論
- [ ] 新增評論後商品頁平均評分即時更新（revalidate）

---

### Phase 8 — Admin
**任務**
- Admin layout（側邊導覽）、權限檢查
- 商品管理：DataTable（搜尋、狀態篩選、分頁）、建立 / 編輯表單（variants 動態欄位、ImageUploader 拖曳排序）、上架 / 封存
- 分類管理（兩層、排序）
- 訂單管理：列表篩選、詳情、狀態變更（依狀態機顯示可用動作）、追蹤號碼
- 庫存調整（`admin_adjust_inventory`）
- 優惠券 CRUD、評論隱藏 / 顯示
- Dashboard：`admin_dashboard_stats`（營收、訂單數、低庫存、最新訂單）
- 異動後 `revalidateTag` 前台快取

**驗收條件**
- [x] Admin 建立商品（草稿）→ 前台不可見 → 上架 → 前台立即可見（`updateTag(catalog)`；新商品頁先顯示 App Shell 再存入 ISR）
- [x] 有訂單的商品無法刪除，只能封存
- [x] 訂單狀態只顯示合法的下一步；直接呼叫 RPC 傳非法狀態被 DB 拒絕（`db:verify-admin`）
- [x] 所有 admin Server Action 以 customer 身分呼叫時失敗（測試覆蓋）— 商品管理部分完成
- [x] 庫存調整產生 `inventory_adjustments` 紀錄
- [ ] E2E：admin 建立商品 → customer 購買 → admin 出貨 → customer 看到 `shipped`

---

### Phase 9 — Polish
**任務**
- 全站微互動檢查（§5.2 清單）、page transition、skeleton / `loading.tsx`
- 靜態頁：About、FAQ、Shipping、Privacy
- A11y 全面稽核（axe + 鍵盤手動測試 + VoiceOver / NVDA 抽測）
- 效能優化：bundle analyzer、圖片 `sizes`、LazyMotion、字體 subset
- 錯誤頁（error / global-error）插畫
- 文案語氣統一

**驗收條件**
- [ ] 所有主要頁面 Lighthouse mobile：Performance ≥ 90、A11y ≥ 95、Best Practices ≥ 95、SEO ≥ 95
- [ ] `@axe-core/playwright` 掃描所有主要頁面 0 critical / serious
- [ ] 僅用鍵盤可完成：搜尋 → 加購 → 結帳
- [ ] CLS < 0.1（所有圖片有尺寸）
- [ ] 首頁 First Load JS 符合 PRD 目標

---

### Phase 10 — Launch
**任務**
- 測試補強至目標覆蓋率、E2E 在 Chromium + WebKit mobile 執行
- Production Supabase project：migration、seed（demo 資料）、Auth URL 設定、pg_cron
- Vercel production env vars、Stripe webhook endpoint（production URL）
- README：專案介紹、截圖 / GIF、架構圖、技術決策（ADR 摘要）、本地開發步驟、demo 帳號、測試指令
- `docs/adr/` 記錄重要決策（選配）
- 作品集素材：Lighthouse 截圖、demo 影片

**驗收條件**
- [ ] Production URL 可公開存取，demo 帳號可走完完整流程（含 admin）
- [ ] CI 全綠（lint、typecheck、unit、db test、e2e）
- [ ] README 依步驟可在乾淨環境 30 分鐘內跑起本地開發
- [ ] 無任何 secret 出現在 repo 或 client bundle（`git-secrets` / 搜尋 bundle 檢查）
- [ ] Supabase Security Advisor 與 Performance Advisor 無 error 等級警告

---

## 3. 里程碑

| Milestone | 包含 Phase | Demo 能力 |
|---|---|---|
| **M1 — Walking Skeleton** | 0–3 | 可部署、可登入、design system 完成 |
| **M2 — Browsable Store** | 4–5 | 可瀏覽、搜尋、加入購物車 |
| **M3 — Transactable Store（MVP）** | 6–7 | 可付款、查訂單、評論 |
| **M4 — Portfolio Ready** | 8–10 | 後台、打磨、上線 |

---

## 4. 通用 Definition of Done（每個任務 / PR）

- [ ] TypeScript 無錯誤、ESLint 無錯誤
- [ ] 新增 / 修改的 domain logic 有 unit test；新的 RLS policy / DB function 有 pgTAP 測試
- [ ] 所有使用者輸入在 server 端以 Zod 驗證
- [ ] 新表已啟用 RLS 並有明確 policy
- [ ] UI 在 mobile（375px）與 desktop（1280px）檢查過
- [ ] 互動元件可鍵盤操作、有 focus 樣式
- [ ] 有 loading、empty、error 三種狀態
- [ ] Schema 變更有 migration 並重新產生 types
- [ ] PR 描述包含變更摘要與測試方式；Preview deploy 可運作
- [ ] 相關文件（docs/）已同步更新

---

## 5. 待確認技術決策

以下決策會影響實作，**請在進入 Phase 1 前確認**。每項附上建議方案（⭐）。

### A. 產品範圍
| # | 決策 | 選項 | 建議 |
|---|---|---|---|
| A1 | 金流 | ✅ **已確認：模擬付款**（2026/12/21） | 由 DB function 建立訂單並鎖定金額 / 扣庫存，「付款」只變更訂單狀態；Stripe 列為之後的加分項 |
| A2 | 幣別與地區 | ✅ **已確認：TWD / 台灣地址格式**（2026/12/21） | 金額以整數「元」儲存；地址欄位見 DATABASE_SCHEMA `addresses` |
| A3 | 介面語言 | ✅ **已確認：繁體中文（台灣）**（2026/12/21） | 文案集中於 `src/lib/i18n/zh-TW.ts`，日後可加 `en.ts`；多語路由列為 P2 |
| A4 | 是否允許訪客結帳 | ✅ **已確認：結帳需登入**（2026/12/21） | 訪客可瀏覽與使用瀏覽器購物車，登入後合併 |
| A5 | Admin 退款 | ① 只改狀態 ② 呼叫 Stripe Refund API | ⭐① v1；② 列為 P2 |
| A6 | 訂單確認 email | ① 不做 ② Resend + React Email | ⭐① v1，P2 再加 |
| A7 | Google OAuth | ① P1 實作 ② 不做 | ⭐① 需要你建立 Google Cloud OAuth client |
| A8 | `delivered → refunded` 是否允許 | 是 / 否 | ⭐否（v1 退貨不在範圍內） |

### B. 技術選擇
| # | 決策 | 選項 | 建議 |
|---|---|---|---|
| B1 | UI primitives | ① shadcn/ui（Radix）客製 ② 純手刻 ③ React Aria | ⭐① 無障礙有保障，外觀全部自訂，不會看起來像預設 shadcn |
| B2 | 元件展示 | ① `/styleguide` dev 頁面 ② Storybook | ⭐① 輕量；② 作品集加分但維護成本高 |
| B3 | Package manager | ✅ **npm**（本機無 pnpm） | 安裝新套件若遇 npm 11 peer 解析錯誤（`edgesOut`），單次加 `--legacy-peer-deps` |
| B4 | DB 測試 | ① pgTAP ② 只用 Vitest 打 Supabase local | ⭐① 直接驗證 RLS，面試亮點 |
| B5 | 付款逾時補償 | ① Stripe `expired` webhook + pg_cron ② 只靠 webhook | ⭐① 雙保險 |
| B6 | 運費 / 免運門檻設定位置 | ① DB `store_settings` 表（admin 可改）② 程式常數 | ⭐② v1 常數（寫在 DB function），① 列 P2 |
| B7 | 錯誤監控 | ① Sentry ② 只用 Vercel logs | ⭐② v1，上線前視情況加 ① |
| B8 | Rate limiting（Server Actions） | ① Upstash Redis ② 不做（依賴 Supabase Auth 限流） | ⭐② v1 |
| B9 | Dark mode | 做 / 不做 | ⭐不做（token 保留擴充） |

### C. 環境與資源
| # | 決策 | 需要你提供 / 確認 |
|---|---|---|
| C1 | Supabase 環境數量 | ⭐兩個 project：`staging`（Preview 用）+ `production`；免費方案每組織限 2 個 active project |
| C2 | 本機 Docker | ⚠️ 目前未安裝。已確認（2026/12/21）：商品 / 購物車先以 server-side mock 資料層實作，**進入會員功能前改接 Supabase**。✅ 已確認（2026/12/21）：使用 **Supabase Cloud**（不裝 Docker）；migration 以 `supabase db push` 套用到 Cloud 專案，pgTAP 測試屆時改在 Cloud 上執行或延後 |
| C3 | 帳號 | GitHub repo（公開 / 私有？）、Vercel、Supabase、Stripe 帳號 |
| C4 | 網域 | 使用 `*.vercel.app` 或自訂網域 |
| C5 | 商品圖片與插畫來源 | ① 自行拍攝 / 繪製 ② AI 生成 ③ Unsplash 等可商用圖庫（Moko 需原創） |
| C6 | 文件語言 | 規劃文件目前為繁中；README 是否改為英文（建議英文，對海外面試官友善） |
| C7 | Git 策略 | ⭐trunk-based：`main` + 短期 feature branch + PR（squash merge） |
