# MORI Lifestyle Store

> **Little Things, Better Days.** — 讓日常變好一點的小東西。

日系療癒風格的生活選物電商，是一個**全端作品集專案**。前台涵蓋逛商品、搜尋、購物車、會員、收藏、結帳與訂單，後台涵蓋商品、分類、庫存、訂單、優惠券與會員管理。

> ⚠️ **展示用網站**
> - 付款是**模擬流程**，不會實際扣款，也不會出貨。
> - 請不要輸入真實的個人資料或付款資訊。

## 功能

### 前台（顧客）

| 功能 | 說明 |
|---|---|
| 商品瀏覽 | 依分類、價格區間、是否有現貨篩選，6 種排序，分頁；篩選條件存在網址，可以直接分享 |
| 搜尋 | 中文模糊比對，全形與半形、「台」與「臺」視為相同 |
| 商品頁 | 多規格選擇、即時庫存、相關商品、結構化資料（JSON-LD） |
| 購物車 | 訪客也能使用；價格、運費與庫存一律由伺服器重新計算 |
| 會員 | 註冊、Email 驗證、登入、忘記密碼、修改個人資料、地址簿 |
| 收藏 | 存在會員帳號裡；未登入時按愛心，登入後會自動完成收藏 |
| 結帳 | 可選宅配或超商取貨、使用優惠碼；金額由資料庫函式計算，並鎖定庫存 |
| 訂單 | 模擬付款成功或失敗；30 分鐘未付款自動取消；可查看狀態歷程與物流單號 |
| SEO | metadata、Open Graph、`robots.txt`、`sitemap.xml` |

### 後台（管理者，`/admin`）

- 營運總覽：營收、訂單、低庫存提醒
- 商品管理：新增、編輯、上下架、刪除，最多 8 張圖片
- 分類管理
- 庫存調整，所有異動都會留下紀錄
- 訂單狀態流程：出貨需要填物流單號，支援退款
- 優惠券管理
- 會員管理，包含變更角色

## 技術架構

| 項目 | 技術 |
|---|---|
| 框架 | Next.js 16.5（App Router、Cache Components、Partial Prefetching） |
| 語言 | TypeScript（strict） |
| 樣式 | Tailwind CSS v4，使用自訂語意化 design token |
| 後端服務 | Supabase：PostgreSQL、Auth、Storage |
| 資料狀態 | TanStack Query（伺服器資料）、Zustand（訪客購物車） |
| 表單 | React Hook Form + Zod（前後端共用同一份 schema） |
| UI 元件 | Radix UI primitives、lucide-react 圖示、Motion 動畫 |
| 測試 | Vitest + React Testing Library、Playwright |

### 安全設計

- **資料庫是安全邊界。**
  - 每張資料表都啟用 RLS，會員只能讀寫自己的資料。
  - 未登入的訪客只能讀取上架中的商品與分類。
- **金額與庫存只在 PostgreSQL 函式內計算。** 下單、付款、取消、退款都在同一個交易中完成，伺服器不接受瀏覽器送來的價格。
- **後台權限有四層檢查：** Proxy、頁面、Server Action、資料庫函式（`security definer` 函式會呼叫 `assert_admin()`）。非管理者存取後台會得到 404。
- **網站本身不使用 Supabase Secret Key。** 它只用在本機的驗證腳本、建立管理者腳本與 E2E 測試。

### 目錄結構

```
src/
  app/            路由（(shop) 前台、admin 後台、api Route Handlers）
  features/       依功能分組：catalog、cart、auth、checkout、orders、wishlist、admin…
  components/     共用 UI 與版面
  lib/            Supabase client、環境變數、格式化、i18n（zh-TW）
supabase/
  migrations/     資料表、RLS、資料庫函式與範例商品資料
e2e/              Playwright 端對端測試
scripts/          連線檢查、RLS／訂單／後台驗證、建立管理者
docs/             產品需求、技術架構、資料庫、設計系統、開發路線圖
```

## 本機安裝

需要 **Node.js 20.9 以上**，以及一個 Supabase 專案。

```bash
npm install
cp .env.example .env.local   # 填入你自己的 Supabase 設定
npm run db:check             # 確認連得上 Supabase（不會印出金鑰）
npm run dev                  # http://localhost:3000
```

### 建立資料庫

用 Supabase CLI 連結你的專案，再套用 migrations。範例商品資料也包含在 migration 裡。

```bash
npx supabase login
npx supabase link --project-ref <你的 project ref>
npm run db:push
```

### 設定管理者

先在網站上註冊帳號，再執行：

```bash
npm run admin:grant -- <你的 Email>
```

### 測試用優惠碼

| 代碼 | 內容 |
|---|---|
| `WELCOME10` | 9 折，最多折 NT$ 200，每人限用一次 |
| `SAKURA200` | 滿 NT$ 1,500 折 NT$ 200 |
| `EXPIRED` | 已過期，用來測試錯誤訊息 |

## 環境變數

| 變數 | 用途 | 網站需要？ |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 專案 URL | ✅ 必要 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key（可以公開，權限受 RLS 限制） | ✅ 必要 |
| `NEXT_PUBLIC_SITE_URL` | 網站正式網址，例如 `https://mori.example.com`，不加結尾 `/`。用於驗證信連結、canonical、sitemap | 建議設定 |
| `SUPABASE_SECRET_KEY` | 會略過 RLS，**只給本機腳本與 E2E 測試使用** | ❌ 不要放進部署環境 |

在 Vercel 上沒有設定 `NEXT_PUBLIC_SITE_URL` 時，會依序改用：

1. Vercel 自動提供的正式網域（`VERCEL_PROJECT_PRODUCTION_URL`）
2. 這次部署的網址（`VERCEL_URL`）

`.env.local` 已列在 `.gitignore` 中，請勿提交。

## 部署（Vercel + Supabase）

1. 在 Vercel 匯入這個 GitHub repository。Framework 會自動偵測為 Next.js，Build Command 使用預設的 `npm run build`。
2. 在 Environment Variables 設定上表標示「網站需要」的變數。
   - Supabase 相關變數在 **build 時就會用到**：商品頁會預先產生，圖片網域也要先設定好。
3. 部署後，到 Supabase Dashboard → **Authentication → URL Configuration**：
   - **Site URL**：填入正式網址。
   - **Redirect URLs**：加入 `https://<正式網域>/auth/callback` 與 `https://<正式網域>/auth/confirm`。
     - 如果要讓 Preview 部署也能收驗證信，再加入 `https://*-<你的 Vercel 帳號>.vercel.app/**`。
4. Supabase 內建的寄信服務每小時只能寄送少量信件。正式展示時，建議在 Authentication → SMTP Settings 改用自己的 SMTP 服務。

## 指令

| 指令 | 說明 |
|---|---|
| `npm run dev` | 開發伺服器 |
| `npm run build` / `npm start` | 正式版建置與啟動 |
| `npm run typecheck` | TypeScript 型別檢查 |
| `npm run lint` | ESLint |
| `npm test` | Vitest 單元與元件測試 |
| `npm run test:e2e` | Playwright E2E，需要先 `npm run build`；會用 Secret Key 建立暫時帳號，跑完自動刪除 |
| `npm run check:contrast` | 檢查設計 token 色彩對比是否符合 WCAG |
| `npm run db:verify-rls` | 對雲端資料庫實測 RLS（會建立暫時使用者，跑完自動刪除） |
| `npm run db:verify-orders` | 實測結帳、庫存鎖定、付款與取消 |
| `npm run db:verify-admin` | 實測後台函式、商品 CRUD 與 Storage 權限 |

## 素材與第三方資源

- **原創內容：** 品牌、吉祥物 Moko、商品插圖（以程式繪製的 SVG）與所有文案，都是本專案原創。商品與品牌皆為虛構。
- **字體：** [Noto Sans TC](https://fonts.google.com/noto/specimen/Noto+Sans+TC) 與 [Nunito](https://fonts.google.com/specimen/Nunito)，SIL Open Font License，透過 `next/font` 自行託管。
- **圖示：** [Lucide](https://lucide.dev)，ISC License。
- **套件：** Next.js、React、Supabase、Radix UI、TanStack Query、Zustand、React Hook Form、Zod、Motion 等，授權見各套件。

## 文件

- [產品需求](docs/PRODUCT_REQUIREMENTS.md)
- [技術架構](docs/TECHNICAL_ARCHITECTURE.md)
- [資料庫結構](docs/DATABASE_SCHEMA.md)
- [設計系統](docs/UI_DESIGN_SYSTEM.md)
- [開發路線圖](docs/DEVELOPMENT_ROADMAP.md)
