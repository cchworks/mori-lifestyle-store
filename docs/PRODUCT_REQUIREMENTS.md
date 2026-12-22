# MORI Lifestyle Store — Product Requirements Document (PRD)

> **Little Things, Better Days.**
> 狀態：Draft v0.1（待確認）｜最後更新：2026-12-21
> 相關文件：[TECHNICAL_ARCHITECTURE](./TECHNICAL_ARCHITECTURE.md) · [DATABASE_SCHEMA](./DATABASE_SCHEMA.md) · [UI_DESIGN_SYSTEM](./UI_DESIGN_SYSTEM.md) · [DEVELOPMENT_ROADMAP](./DEVELOPMENT_ROADMAP.md)

---

## 1. 產品概述

### 1.1 一句話描述
MORI 是一個帶有日系可愛風格（kawaii）的生活選物電商，販售文具、居家小物、餐具、香氛與季節限定商品，讓購物本身就是一件療癒的小事。

### 1.2 品牌設定
| 項目 | 內容 |
|---|---|
| 名稱 | MORI（森 / もり）—「一片讓人放鬆的小森林」 |
| Tagline | Little Things, Better Days. |
| 品牌個性 | 溫柔、俏皮、細膩、有質感（可愛但不幼稚） |
| 吉祥物 | 「Moko」— 一顆圓滾滾、頭頂長著小葉子的森林精靈（原創角色，用於 empty state、loading、toast、404） |
| 調性 | Pastel、圓角、柔和陰影、輕盈的動態回饋 |

### 1.3 專案目標
1. **作品集目標**：展示 production-quality 的 full stack 能力——架構設計、資料建模、權限安全、測試、CI/CD、UI/UX 細節。
2. **產品目標**：完成一個「真的可以走完購物流程」的電商，包含金流（測試模式）、庫存、訂單狀態與後台管理。
3. **工程目標**：程式碼可維護、型別安全、有自動化測試、可一鍵部署。

### 1.4 非目標（Non-goals，v1 不做）
- 真實金流收款、發票開立、物流串接（使用 Stripe test mode 與手動出貨狀態）
- 多賣家 marketplace
- 會員點數 / 訂閱制
- 原生 App
- 即時客服
- 多幣別（v1 單一幣別，見決策清單）

---

## 2. 使用者角色與權限

### 2.1 Personas
| Persona | 描述 | 核心需求 |
|---|---|---|
| **Yuki（訪客 Guest）** | 22 歲大學生，在 IG 看到商品點進來 | 快速瀏覽、好看、手機上順暢 |
| **Hana（會員 Customer）** | 28 歲上班族，常買文具和香氛 | 收藏清單、快速結帳、查訂單 |
| **Ken（管理員 Admin）** | 店主 / 營運 | 上架商品、管理庫存、處理訂單 |

### 2.2 權限矩陣（Permission Matrix）

| 功能 | Guest | Customer | Admin |
|---|:-:|:-:|:-:|
| 瀏覽商品 / 分類 / 搜尋 | ✅ | ✅ | ✅ |
| 查看評論 | ✅ | ✅ | ✅ |
| 加入購物車 | ✅（本機） | ✅（雲端同步） | ✅ |
| 收藏（Wishlist） | ❌ → 導向登入 | ✅ | ✅ |
| 結帳 | ❌ → 導向登入 | ✅ | ✅ |
| 查看自己的訂單 | ❌ | ✅（僅本人） | ✅（全部） |
| 撰寫評論 | ❌ | ✅（僅已購買且已送達） | ✅ |
| 管理地址 / 個人資料 | ❌ | ✅（僅本人） | ✅（僅本人） |
| 進入 `/admin` | ❌ | ❌ | ✅ |
| 商品 / 分類 / 優惠券 CRUD | ❌ | ❌ | ✅ |
| 更新訂單狀態 | ❌ | ❌（僅可取消 `pending_payment`） | ✅ |
| 隱藏評論 | ❌ | ❌ | ✅ |

> 權限由 **資料庫 RLS** 強制執行，前端 UI 隱藏僅是 UX，不是安全邊界。詳見 DATABASE_SCHEMA §6。

---

## 3. 功能需求（Functional Requirements）

優先級：**P0** = MVP 必做｜**P1** = v1 應做｜**P2** = 加分項（時間允許）

### 3.1 首頁 Home（FR-HOME）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-HOME-01 | Hero 區塊：插畫 + tagline + CTA（Shop Now） | P0 |
| FR-HOME-02 | 精選分類（Category tiles，含插畫 icon） | P0 |
| FR-HOME-03 | 新品 / 熱門 / 精選商品輪播（Featured products） | P0 |
| FR-HOME-04 | 季節主題系列（Collection，例：Sakura Season、Cozy Winter） | P1 |
| FR-HOME-05 | 品牌故事區塊 + 吉祥物 Moko | P1 |
| FR-HOME-06 | Newsletter 訂閱表單（僅儲存 email，不實際寄送） | P2 |

**驗收條件**
- 首頁為 Server Component 渲染，LCP < 2.5s（Vercel 部署、4G 模擬）。
- 精選商品來源為 `products.is_featured = true` 且 `status = 'active'`。
- 手機（375px）、平板（768px）、桌機（1280px）版面皆無水平捲軸。

### 3.2 商品目錄 Catalog（FR-CAT）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-CAT-01 | 商品列表頁 `/products`，分頁（每頁 24 筆） | P0 |
| FR-CAT-02 | 分類頁 `/categories/[slug]`（支援兩層分類） | P0 |
| FR-CAT-03 | 篩選：分類、價格區間、是否有庫存、標籤 | P0 |
| FR-CAT-04 | 排序：最新、價格低→高、價格高→低、熱門（銷量）、評分 | P0 |
| FR-CAT-05 | 篩選與排序狀態同步到 URL search params（可分享、可返回） | P0 |
| FR-CAT-06 | 關鍵字搜尋 `/search?q=`（名稱、描述、標籤；支援模糊比對） | P0 |
| FR-CAT-07 | 搜尋框 autocomplete（debounce 300ms，最多 6 筆建議） | P1 |
| FR-CAT-08 | 系列頁 `/collections/[slug]` | P1 |
| FR-CAT-09 | 最近瀏覽商品（localStorage，最多 10 筆） | P2 |

**驗收條件**
- 只顯示 `status = 'active'` 的商品；`draft` / `archived` 對非 admin 完全不可見（RLS 層保證）。
- 篩選組合後重新整理頁面，結果與 UI 狀態一致。
- 無結果時顯示 Moko 的 empty state 與「清除篩選」按鈕。
- 搜尋輸入含特殊字元（`%`, `'`, `<script>`）不會造成錯誤或 XSS。

### 3.3 商品詳情 Product Detail（FR-PDP）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-PDP-01 | 圖片 gallery（多圖、縮圖切換、手機可滑動） | P0 |
| FR-PDP-02 | 名稱、價格、原價（劃線）、簡述、詳細描述（Markdown） | P0 |
| FR-PDP-03 | 規格選擇（Variant：顏色 / 尺寸），切換後價格、庫存、圖片連動 | P0 |
| FR-PDP-04 | 數量選擇器，上限 = min(庫存, 10) | P0 |
| FR-PDP-05 | 加入購物車（帶動畫回饋 + toast） | P0 |
| FR-PDP-06 | 庫存狀態：有貨 / 剩少量（≤5）/ 售完（按鈕 disabled） | P0 |
| FR-PDP-07 | 加入收藏（愛心動畫） | P1 |
| FR-PDP-08 | 評論列表 + 平均評分 + 星等分布 | P1 |
| FR-PDP-09 | 相關商品（同分類） | P1 |
| FR-PDP-10 | SEO：動態 metadata、Open Graph 圖、JSON-LD `Product` schema | P0 |
| FR-PDP-11 | 圖片放大檢視（lightbox） | P2 |

**驗收條件**
- 不存在或非 active 的 slug 回傳 404 頁（Moko 迷路插畫）。
- 選擇售完的 variant 時，「加入購物車」disabled 並顯示「售完」。
- Google Rich Results Test 可解析 Product schema。

### 3.4 購物車 Cart（FR-CART）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-CART-01 | Cart drawer（側邊抽屜）+ 完整購物車頁 `/cart` | P0 |
| FR-CART-02 | 修改數量、移除商品、小計、運費、總計 | P0 |
| FR-CART-03 | Guest 購物車存在 localStorage | P0 |
| FR-CART-04 | 登入後 guest 購物車 **合併** 至雲端購物車（同 variant 數量相加，不超過庫存） | P0 |
| FR-CART-05 | 免運門檻提示進度條（例：再買 NT$200 免運） | P1 |
| FR-CART-06 | 套用優惠券（於結帳頁驗證） | P1 |
| FR-CART-07 | 商品下架 / 庫存不足時於購物車標示並阻止結帳 | P0 |
| FR-CART-08 | Optimistic update（數量變更立即反映，失敗則回滾 + toast） | P1 |

**驗收條件**
- 購物車價格 **一律以伺服器端即時價格計算**，前端快取價格僅供顯示。
- 未登入加 3 件 → 登入 → 購物車仍有 3 件且已寫入 DB。
- 兩個分頁同時操作，重新整理後以 DB 為準。

### 3.5 收藏 Wishlist（FR-WISH）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-WISH-01 | 加入 / 移除收藏（需登入，未登入時導向登入並於登入後完成動作） | P1 |
| FR-WISH-02 | `/account/wishlist` 收藏列表，可直接加入購物車 | P1 |

### 3.6 結帳與付款 Checkout（FR-CHK）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-CHK-01 | 結帳需登入 | P0 |
| FR-CHK-02 | 選擇 / 新增收件地址（React Hook Form + Zod 驗證） | P0 |
| FR-CHK-03 | 選擇配送方式（標準宅配 / 超商取貨 — 僅記錄，不串接） | P1 |
| FR-CHK-04 | 訂單摘要（品項、小計、折扣、運費、總計） | P0 |
| FR-CHK-05 | 建立訂單時於 **單一 DB transaction** 內：驗證庫存 → 鎖定庫存 → 建立訂單與明細快照 | P0 |
| FR-CHK-06 | 導向 Stripe Checkout（test mode）付款 | P0 |
| FR-CHK-07 | Stripe webhook 確認付款 → 訂單轉為 `paid` → 清空購物車 | P0 |
| FR-CHK-08 | 付款逾時（30 分鐘）或取消 → 訂單 `cancelled` 並釋放庫存 | P0 |
| FR-CHK-09 | 付款成功頁（感謝插畫 + 訂單編號）；失敗 / 取消頁可重新付款 | P0 |
| FR-CHK-10 | 優惠券（百分比 / 固定金額、最低消費、使用期限、使用次數上限） | P1 |
| FR-CHK-11 | 訂單確認 email | P2 |

**驗收條件**
- 前端傳入的價格 **完全不被信任**；金額全由 DB function 計算。
- 兩個使用者同時購買最後 1 件庫存，只有 1 筆訂單成功，另一位得到明確錯誤訊息（併發測試）。
- 同一 Stripe event 重送多次，訂單狀態只變更一次（idempotency）。
- 使用 Stripe test card `4242 4242 4242 4242` 可完整走完流程。

### 3.7 會員 Auth & Account（FR-AUTH / FR-ACC）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-AUTH-01 | Email + 密碼註冊（含 email 驗證） | P0 |
| FR-AUTH-02 | 登入 / 登出 | P0 |
| FR-AUTH-03 | 忘記密碼 / 重設密碼 | P0 |
| FR-AUTH-04 | Google OAuth 登入 | P1 |
| FR-AUTH-05 | 登入後導回原頁面（`?next=`，只允許站內相對路徑，防 open redirect） | P0 |
| FR-ACC-01 | 個人資料（顯示名稱、頭像上傳） | P1 |
| FR-ACC-02 | 地址簿 CRUD（最多 5 筆，可設預設） | P0 |
| FR-ACC-03 | 訂單列表與詳情（狀態時間軸） | P0 |
| FR-ACC-04 | 取消尚未付款的訂單 | P1 |
| FR-ACC-05 | 撰寫評論（1–5 星 + 文字，每商品一則，僅限已送達訂單內商品） | P1 |

**驗收條件**
- 密碼規則：≥ 8 字元，含英文與數字（Zod schema 與 Supabase Auth 設定一致）。
- 使用者 A 以任何方式（改 URL、直接呼叫 API）都無法讀取使用者 B 的訂單、地址（RLS 整合測試覆蓋）。
- 頭像限制 2MB、僅 jpeg/png/webp。

### 3.8 後台 Admin（FR-ADM）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-ADM-01 | Dashboard：今日 / 本月營收、訂單數、低庫存商品、最新訂單 | P1 |
| FR-ADM-02 | 商品 CRUD（含 variant、多圖上傳排序、草稿 / 上架 / 封存） | P0 |
| FR-ADM-03 | 分類 CRUD（兩層、排序） | P0 |
| FR-ADM-04 | 訂單列表（篩選狀態、搜尋訂單編號 / email）與詳情 | P0 |
| FR-ADM-05 | 訂單狀態變更（依狀態機限制合法轉換，寫入歷史紀錄） | P0 |
| FR-ADM-06 | 庫存調整（記錄調整原因） | P1 |
| FR-ADM-07 | 優惠券 CRUD | P1 |
| FR-ADM-08 | 評論管理（隱藏 / 顯示） | P1 |
| FR-ADM-09 | 系列（Collection）管理 | P2 |

**驗收條件**
- 非 admin 存取 `/admin/*` → 404（不暴露後台存在）。
- 已有訂單的商品不能硬刪除，只能封存（archived）。
- 訂單狀態只能依狀態機轉換（例：`delivered` 不能回到 `paid`），違反時 DB 拒絕。

### 3.9 靜態與輔助頁面（FR-MISC）

| ID | 需求 | 優先級 |
|---|---|---|
| FR-MISC-01 | About / FAQ / 運送與退換貨政策 / 隱私權政策 | P1 |
| FR-MISC-02 | 404、500 錯誤頁（插畫） | P0 |
| FR-MISC-03 | `sitemap.xml`、`robots.txt` | P0 |

---

## 4. 核心使用者流程

### 4.1 購買流程（Happy Path）
```
首頁 → 分類/搜尋 → 商品頁 → 選規格 → 加入購物車（drawer 開啟）
 → 前往結帳 →（未登入→登入→合併購物車→回到結帳）
 → 選地址 → 套用優惠券 → 建立訂單（鎖庫存, pending_payment）
 → Stripe Checkout → 付款成功 → webhook 將訂單設為 paid
 → 成功頁 → 會員中心查看訂單
```

### 4.2 訂單狀態機
```
pending_payment ──(webhook: paid)──▶ paid ──▶ processing ──▶ shipped ──▶ delivered
       │                               │            │
       │(逾時/取消)                     │(admin)     │(admin)
       ▼                               ▼            ▼
   cancelled                        refunded     refunded
```
- `pending_payment → cancelled`：釋放庫存。
- `paid/processing → refunded`：釋放庫存（admin 操作，v1 僅改狀態，不實際退款或可呼叫 Stripe refund — 見決策清單）。

---

## 5. 非功能需求（Non-functional Requirements）

| 類別 | 需求 |
|---|---|
| **效能** | Lighthouse（mobile）Performance ≥ 90；LCP < 2.5s、INP < 200ms、CLS < 0.1；首頁 JS（gzip）< 150KB |
| **無障礙** | WCAG 2.2 AA；所有互動元件可鍵盤操作；文字對比 ≥ 4.5:1；尊重 `prefers-reduced-motion`；axe 自動檢測 0 critical |
| **SEO** | SSR/SSG 商品頁、語意化 HTML、canonical URL、OG 圖、JSON-LD |
| **安全** | RLS 全表啟用；所有寫入經 Zod 驗證；secret key 永不進入 client bundle；webhook 簽章驗證；安全 headers（CSP 等） |
| **可靠性** | 金額與庫存變更在 DB transaction 內；webhook idempotent；錯誤皆有使用者可理解的訊息 |
| **響應式** | 320px – 1920px；Mobile-first |
| **瀏覽器** | Chrome、Safari、Firefox、Edge 最新兩版；iOS Safari 16+ |
| **可維護性** | TypeScript strict；ESLint 0 error；單元測試覆蓋 domain logic ≥ 80%；關鍵流程 E2E |
| **可觀測性** | 錯誤記錄（server log + 可選 Sentry）；Vercel Analytics / Speed Insights |

---

## 6. 成功指標（作品集角度）

- [ ] 面試官可在 3 分鐘內用 demo 帳號走完：瀏覽 → 加購 → 付款 → 查訂單 → 進後台改狀態。
- [ ] README 有架構圖、技術決策說明、測試報告與 Lighthouse 截圖。
- [ ] CI 全綠：lint、type-check、unit、E2E。
- [ ] 公開可訪問的 Vercel production URL。

---

## 7. 假設與待確認

見 [DEVELOPMENT_ROADMAP §5 待確認技術決策](./DEVELOPMENT_ROADMAP.md#5-待確認技術決策) 及本文件末的彙整。主要假設：
- 單一幣別：新台幣 TWD（已確認，A2）
- 介面語言：繁體中文（台灣）為主（已確認，A3），日文僅作裝飾；文案集中於 `src/lib/i18n/zh-TW.ts`，保留日後加入英文的空間
- 商品資料為 seed 假資料（約 8 個分類、60 件商品），圖片使用自製或可商用授權素材
