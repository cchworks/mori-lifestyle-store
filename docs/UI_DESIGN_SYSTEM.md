# MORI Lifestyle Store — UI Design System

> 狀態：**v1.0 已實作（Phase 2 元件 + 首頁，Mock Data）**｜最後更新：2026-12-21
> Token 來源：[src/app/globals.css](../src/app/globals.css)（Tailwind v4 `@theme`，**唯一真相來源**）
> 元件：`src/components/ui/`、`src/components/layout/`、`src/components/illustrations/`
> 線上展示：`/styleguide`（所有元件與狀態的活文件，`noindex`）
> 對比檢查：`npm run check:contrast`（[scripts/check-contrast.mjs](../scripts/check-contrast.mjs)）

---

## 1. 設計理念

**「可愛，但有質感」（Kawaii, but premium）**

| 原則 | 說明 | 反例 |
|---|---|---|
| **Soft** | 大圓角、柔和陰影、低飽和 pastel | 銳利直角、純黑重陰影 |
| **Playful** | 小插畫、彈性動畫、俏皮文案 | 每個元素都在動、閃爍 |
| **Calm** | 充足留白、清楚層級、一次一個重點 | 資訊塞滿、多個 CTA 搶注意力 |
| **Premium** | 商品攝影為主角、一致的網格、精緻字體排印 | 卡通化取代商品本身 |
| **Inclusive** | 對比足夠、鍵盤可用、尊重減少動態設定 | Pastel 文字放在白底上 |

> **關鍵規則**：Pastel 色用於 **背景、插畫、裝飾**；**文字與互動元件邊框一律使用深色階（700–900）**，確保 WCAG AA。

---

## 2. Color Tokens

> Tailwind 預設色板已用 `--color-*: initial` **整個移除**，專案中只存在 MORI 色彩，從根本避免「預設模板感」。

### 2.1 品牌色板（每色 50–900 十階，完整值見 globals.css）

| Token | 名稱 | 100 | 300 | 500 | 700 | 900 | 用途 |
|---|---|---|---|---|---|---|---|
| `sakura` | 櫻 | `#FFE6EC` | `#FFB3C6` | `#F27396` | `#BF3F67` | `#6B2039` | **Primary**：CTA、強調、愛心 |
| `matcha` | 抹茶 | `#E2F1D9` | `#A9D493` | `#69A64E` | `#3F6E2D` | `#213A18` | Success、森林、Footer |
| `sora` | 空 | `#DCEDFA` | `#98C9F0` | `#4E97D4` | `#2A6398` | `#183651` | Info、Focus ring、Brand story |
| `yuzu` | 柚子 | `#FFF2C6` | `#FFDB66` | `#EDB315` | `#9C7008` | `#4D3705` | 促銷、評分星、公告列 |
| `fuji` | 藤 | `#EEE7FC` | `#C7B4F3` | `#9475DE` | `#6346A8` | `#34255A` | Secondary、新品、季節 |
| `momo` | 桃 | `#FFE9DC` | `#FFB994` | `#F57F4B` | `#B24D26` | `#602914` | 暖色點綴、插畫 |

### 2.2 中性色（暖色調，永不使用純黑 / 冷灰）

| Token | 值 | 用途 |
|---|---|---|
| `mochi-50` | `#FFFCF7` | 頁面背景（暖白） |
| `mochi-100` / `200` | `#FCF6EE` / `#F5ECDF` | 區塊背景、sunken 區 |
| `mochi-300` / `400` | `#EADCC9` / `#D9C6AE` | 分隔線、裝飾邊框 |
| `ink-400` | `#8F8379` | **Input 邊框**（3.7:1，符合 WCAG 1.4.11） |
| `ink-500` | `#776B62` | Subtle 文字（5.2:1 on white） |
| `ink-600` | `#685D55` | 次要文字（6.3:1） |
| `ink-800` / `900` | `#3D3430` / `#2A2320` | 正文 / 標題；也是插畫描邊色 |

### 2.3 語意 Tokens（元件只能使用語意 token）

| Token | 對應 | 用途 |
|---|---|---|
| `canvas` / `surface` / `surface-muted` / `surface-sunken` | mochi-50 / white / mochi-100 / mochi-200 | 背景層級 |
| `line` / `line-strong` | mochi-300 / mochi-400 | 分隔線 |
| `fg` / `fg-strong` / `fg-muted` / `fg-subtle` | ink-800 / 900 / 600 / 500 | 文字 |
| `primary` / `primary-hover` / `primary-soft` / `on-primary` | sakura-700 / 800 / 100 / white | CTA |
| `focus` | sora-600 | 焦點環（4.3:1） |
| `success` / `warning` / `danger` / `info`（+ `-soft`） | matcha-700 / yuzu-800 / `#B83A44` / sora-700 | 狀態 |

> **與 v0.1 的差異**：原規劃 primary 為 sakura-600（`#E05A82`），白字對比僅 3.5:1，**未達 AA**。改用 sakura-700（5.1:1），並以 `sakura-900` 實心偏移陰影維持「粉嫩」觀感。所有文字配對由 `check:contrast` 自動驗證（目前 24 組全數通過）。

- **Dark mode**：v1 不做；語意 token 結構已保留擴充性。

---

## 3. Typography

介面主要語言為**繁體中文（台灣）**，字體以中文可讀性優先。

| 角色 | 字體 | 備註 |
|---|---|---|
| Body / UI（中文、英數） | **Noto Sans TC**（400 / 500 / 700 / 900） | 透過 `next/font` 自託管，fallback 為 PingFang TC、微軟正黑體 |
| Display / Heading | **Nunito**（700 / 800 / 900）→ Noto Sans TC | Nunito 只有拉丁字形：標題中的英數字（品牌標語、價格）是圓體，中文字自動落回 Noto Sans TC |
| Numeric（價格） | Nunito + `tabular-nums` | 價格對齊 |

> **為什麼移除 M PLUS Rounded 1c：** 它是日文字型，含日本漢字字形。用在繁中標題時，「麼、這、黃、骨」等字會混入日式寫法，因此改用 Noto Sans TC。若之後想要圓體中文標題，可評估 jf open 粉圓（Huninn，OFL 授權），但需自行託管並做子集化。

### Type Scale（mobile → desktop，使用 `clamp()`）

中文字面比拉丁字母飽滿，因此標題略縮小、行高加大，並使用正字距。

| Token | Size | Line height | Weight | 用途 |
|---|---|---|---|---|
| `display` | 40 → 68px | 1.05 | 800 | Hero 英文標語 |
| `h1` | 30 → 40px | 1.3 | 900 | 頁面標題 |
| `h2` | 24 → 32px | 1.35 | 900 | 區塊標題 |
| `h3` | 17 → 20px | 1.45 | 700 | 卡片標題 |
| `body-lg` | 18px | 1.8 | 400 | 引言、商品描述 |
| `body` | 16px | 1.75 | 400 | 正文（最小正文字級） |
| `body-sm` | 14px | 1.65 | 400/700 | 輔助資訊 |
| `caption` | 12px | 1.5 | 700 | 標籤、badge（字距 0.04em，中文不轉大寫） |

- 使用方式：`text-h2`、`text-body-sm`…（已註冊到 tailwind-merge，避免與 `text-fg` 等顏色 class 衝突）。
- `body` 設定 `line-break: strict`（避頭尾：句號、逗號不會出現在行首）與 `letter-spacing: 0.01em`。
- 標題 `text-wrap: balance`、段落 `text-wrap: pretty`。
- 數量、件數等短字串加上 `whitespace-nowrap`，避免「36 件商/品」這種斷行。
- 雙語 eyebrow（例：`おすすめ · 店長推薦`）的日文設 `lang="ja"` + `aria-hidden`，只朗讀中文；英文標語設 `lang="en"`。

---

## 4. Spacing、Radius、Shadow、Layout

### Spacing
沿用 Tailwind 4px 基準（`1 = 4px`）。元件內部用 `2–6`，版面用 `8–24`。區塊垂直間距：mobile `py-12`、desktop `py-16`～`py-20`。

### Radius（圓角是品牌核心）
| Token | 值 | 用途 |
|---|---|---|
| `rounded-xs` | 6px | 對話泡泡尾巴 |
| `rounded-sm` | 10px | Checkbox |
| `rounded-md` | 14px | Input、小型商品圖 |
| `rounded-lg` | 20px | 商品圖、Toast |
| `rounded-xl` | 28px | Modal、Drawer、分類 tile |
| `rounded-2xl` | 40px | Spotlight、Newsletter 等大面板 |
| `rounded-full` | 9999px | 按鈕（pill）、badge、chip |

### Shadow（兩個家族）
| Token | 用途 |
|---|---|
| `shadow-soft` | 卡片靜止（暖色調模糊陰影） |
| `shadow-lift` | 卡片 hover |
| `shadow-sticker` | `0 3px 0 ink-800` 實心偏移 — 描邊貼紙、Secondary 按鈕 |
| `shadow-pop` | `0 4px 0 sakura-900` 實心偏移 — Primary 按鈕 |
| `shadow-overlay` | Drawer / 遮罩層 |

> **「貼紙語言」**：可按的東西（按鈕、Modal、Toast、Newsletter 卡）使用 2px 墨色描邊 + 實心偏移陰影；只用來看的東西（商品卡、區塊）使用柔和模糊陰影。這讓「可互動」在視覺上一眼可辨。

### Layout & Breakpoints
| Breakpoint | 寬度 | 商品網格 |
|---|---|---|
| base | < 640px | 2 欄；分類與新品為橫向 scroll-snap |
| `sm` | ≥ 640px | 分類 4 欄 |
| `md` | ≥ 768px | 精選 4 欄、新品輪播 3 張 |
| `lg` | ≥ 1024px | 桌機導覽；精選改為 Spotlight + 2×2；新品 4 張；分類 8 欄 |

- Container：`max-w-[1240px] px-4 sm:px-5`
- 抽屜 / Toast 底部考慮 `env(safe-area-inset-bottom)`。
- **商品圖固定 4:5**（`ProductMedia` 是全站唯一的商品圖框）。

---

## 5. Motion（Framer Motion）

### 5.1 Tokens
| Token | 值 | 用途 |
|---|---|---|
| `duration-fast` | 120ms | hover、按壓 |
| `duration-base` | 200ms | 顏色、透明度 |
| `duration-slow` | 320ms | Drawer、Modal |
| `spring-bouncy` | `{ type: 'spring', stiffness: 400, damping: 17 }` | 按鈕、愛心、badge 數字 |
| `spring-gentle` | `{ type: 'spring', stiffness: 260, damping: 26 }` | Drawer、layout 變化 |
| `ease-out-soft` | `cubic-bezier(0.22, 1, 0.36, 1)` | 進場 |

### 5.2 微互動清單
| 互動 | 動畫 | 備註 |
|---|---|---|
| Button press | `whileTap={{ scale: 0.96 }}` + hover 上浮 1px | 「麻糬感」 |
| Add to cart | 按鈕內 icon 變勾勾 → 商品縮圖拋物線飛向購物車 icon → 購物車 badge 彈跳 | 核心記憶點 |
| Wishlist 愛心 | 填色 + scale 1→1.3→1 + 6 顆小愛心粒子散開 | |
| Product card hover | 上浮 4px + `shadow-lift` + 第二張圖 crossfade | 觸控裝置不觸發 |
| Cart drawer | 右側滑入（spring-gentle）+ 背景 blur | |
| Toast | 從底部彈出，左側 Moko 表情（開心 / 困惑） | |
| Page transition | 內容淡入 + 上移 8px（僅主要區塊，不阻擋互動） | |
| Skeleton | Pastel shimmer（mochi-100 → sakura-50） | |
| Quantity stepper | 數字上下滾動切換 | |
| Empty / 404 | Moko 輕微漂浮 idle 動畫（4s loop） | |
| 結帳成功 | 紙花（confetti，pastel 色）+ Moko 揮手 | 單次 |

### 5.3 動畫規則
- **必須**支援 `prefers-reduced-motion`：使用 `useReducedMotion()`，降級為純透明度變化或無動畫。
- 只動畫 `transform` 與 `opacity`（避免 layout thrashing）。
- 動畫不得延遲使用者操作（例：加入購物車的飛行動畫與 API 呼叫並行）。
- 使用 `LazyMotion` + `m` 元件控制 bundle 大小。

---

## 6. Iconography & Illustration

### Icons
- **Lucide**（`strokeWidth={1.75}`、`strokeLinecap="round"`），尺寸 16 / 20 / 24。
- Icon-only 按鈕必須有 `aria-label`。

### 吉祥物 Moko（原創）
- 造型：圓形麻糬般的身體（mochi-50 底 + sakura 腮紅）、頭頂一片 matcha 色小葉子、豆豆眼。
- 表情變體：`happy`、`wave`、`confused`、`sleepy`、`love`、`lost`。
- 使用情境：empty state、404/500、loading、toast、結帳成功、首頁品牌故事。
- 格式：SVG React 元件（`components/illustrations/Moko.tsx`，props: `mood`, `size`），裝飾性插畫加 `aria-hidden`。
- 來源：※待確認（自行繪製 / AI 輔助後向量化 / 可商用素材）。

### 分類插畫
每個分類一個簡單線條插畫（鉛筆、杯子、蠟燭、小熊…），統一 2px 圓角線條 + 一個 pastel 填色。

### 裝飾元素
- 背景點綴：小花、星星、雲朵 SVG pattern（低透明度）。
- 區塊分隔：波浪形 SVG divider。

---

## 7. 元件清單（Component Inventory）

所有元件位於 `src/components/ui/`，以 **Radix primitives** 為底（※待確認），使用 `cva`（class-variance-authority）管理 variants。

### 7.1 基礎元件
| 元件 | Variants | Sizes | 狀態 |
|---|---|---|---|
| `Button` | primary、secondary、outline、ghost、danger、link | sm / md / lg / icon | default、hover、active、focus-visible、disabled、loading（Moko 小轉圈） |
| `IconButton` | ghost、soft | sm / md | 同上，必填 `aria-label` |
| `Input` / `Textarea` | default | md / lg | focus、error、disabled；搭配 label + helper + error message |
| `Select` | default | md | Radix Select |
| `Checkbox` / `Radio` / `Switch` | — | — | 圓潤自訂外觀 |
| `QuantityStepper` | default、compact | sm / md | min / max 限制 |
| `Badge` | sakura、matcha、yuzu、fuji、neutral | sm / md | 例：NEW、SALE、Low Stock |
| `Chip` | filter（可移除） | — | selected |
| `Rating` | display、input | sm / md | 星星（yuzu-400 填色） |
| `Price` | default、sale | sm / md / lg | 原價劃線、`tabular-nums` |
| `Avatar` | — | sm / md / lg | fallback 為 Moko |
| `Skeleton` | text、rect、circle | — | shimmer |
| `Spinner` | Moko | — | |

### 7.2 複合元件
| 元件 | 說明 |
|---|---|
| `Dialog` / `AlertDialog` | Radix，`radius-xl`，focus trap |
| `Drawer` / `Sheet` | Cart drawer、手機篩選、手機選單 |
| `Toast` | 搭配 Moko 表情；`aria-live="polite"` |
| `Tooltip` / `Popover` | |
| `Tabs` | 商品描述 / 規格 / 評論 |
| `Accordion` | FAQ、手機篩選分組 |
| `Breadcrumb` | 搭配 JSON-LD `BreadcrumbList` |
| `Pagination` | 頁碼 + 上下頁 |
| `EmptyState` | 插畫 + 標題 + 說明 + CTA |
| `DataTable`（admin） | 排序、分頁、篩選（TanStack Table） |
| `ImageUploader`（admin） | 拖曳上傳、排序、預覽 |
| `FormField` | 整合 RHF `Controller` + label + error（`aria-describedby`） |

### 7.3 業務元件（位於 `features/*/components`）
`ProductCard`、`ProductGrid`、`ProductGallery`、`VariantSelector`、`AddToCartButton`、`WishlistButton`、`FilterPanel`、`SortSelect`、`SearchBox`、`CartDrawer`、`CartLineItem`、`FreeShippingProgress`、`OrderSummary`、`AddressForm`、`OrderStatusTimeline`、`ReviewList`、`ReviewForm`、`CategoryTile`、`CollectionHero`。

---

## 8. 關鍵頁面 Layout 草圖

### 8.1 Header（desktop）
```
┌──────────────────────────────────────────────────────────────┐
│ 🍃 MORI   Shop▾  Collections  About      [ 🔍 Search…  ]  ♡ 👤 🛍(3) │
└──────────────────────────────────────────────────────────────┘
```
- 捲動後縮小高度並加上 `backdrop-blur` + 半透明 mochi 背景。
- Mobile：漢堡選單（左）、Logo（中）、購物車（右）；搜尋展開為全寬。

### 8.2 Product Card
```
┌──────────────────┐
│  [NEW]       ♡   │  ← badge 左上、收藏右上
│                  │
│    商品圖 1:1     │  ← radius-lg，hover 換第二張圖
│                  │
├──────────────────┤
│ Sakura Mug       │  ← h3 / 2 行截斷
│ ★ 4.8 (32)       │
│ NT$480  ̶N̶T̶$̶6̶0̶0̶  │
│        [ + 🛍 ]   │  ← 快速加入（單一規格時）
└──────────────────┘
```

### 8.3 PDP（desktop 兩欄 / mobile 單欄 + 底部固定加購列）
```
┌───────────────────────┬──────────────────────┐
│ Gallery               │ Breadcrumb           │
│ [主圖]                │ 名稱 / 評分           │
│ [縮][縮][縮][縮]       │ 價格                  │
│                       │ Variant chips         │
│                       │ 數量  [ Add to Cart ] ♡│
│                       │ 免運提示 / 庫存狀態     │
├───────────────────────┴──────────────────────┤
│ Tabs: Description | Details | Reviews        │
│ Related products                             │
└──────────────────────────────────────────────┘
```

---

## 9. 文案語氣（Voice & Tone）

語言：**繁體中文（台灣）**。不使用簡體字，也不使用中國大陸慣用語（例如寫「品質」不寫「質量」、「訊息」不寫「信息」、「影片」不寫「視頻」、「帳號」不寫「賬號」）。語氣溫暖、口語，但不裝可愛過頭。

| 情境 | ✅ 這樣說 | ❌ 避免 |
|---|---|---|
| 加入購物車 | 「已加入購物車！」+ 查看購物車 | 「操作成功」 |
| 空購物車 | 「購物車還空空的」+ 開始逛逛 | 「購物車為空」 |
| 錯誤 | 「哎呀，出了點狀況」+ 具體的解決方式 | 「Error 500」 |
| 售完 | 「暫時缺貨」+ 收藏提醒 | 單獨顯示「售罄」 |
| 表單驗證 | 「電子信箱格式不正確，例如 hana@example.com」 | 「輸入無效」 |

### 固定用語

| English | 繁中 | English | 繁中 |
|---|---|---|---|
| Home | 首頁 | Checkout | 結帳 |
| Shop | 商品選購 | My Account | 會員中心 |
| Categories | 商品分類 | My Orders | 我的訂單 |
| New Arrivals | 最新上架 | Favorites | 我的收藏 |
| Best Sellers | 熱銷商品 | Search | 搜尋商品 |
| Add to Cart | 加入購物車 | Out of Stock | 暫時缺貨 |
| Buy Now | 立即購買 | In Stock | 現貨供應 |
| Cart | 購物車 | Quantity | 數量 |
| Subtotal | 商品小計 | Shipping Fee | 運費 |
| Total | 訂單總金額 | Order History | 訂單紀錄 |

### 在地化規則

- 所有介面文字集中在 `src/lib/i18n/zh-TW.ts`；元件透過 `import { t } from "@/lib/i18n"` 取用，不寫死字串。之後要加英文版，新增 `en.ts` 並 `satisfies Messages`。
- 金額：新台幣、不帶小數，格式為 `NT$ 1,280`，一律使用 `formatPrice()`。日期為 `YYYY/MM/DD`、時區 Asia/Taipei，使用 `formatDate()` / `formatDateTime()`（`src/lib/format.ts`，以 Intl 實作）。
- 折扣用「X 折」（480 / 600 → 8 折）。
- 地址欄位：收件人姓名、聯絡電話（09 開頭手機）、縣市、鄉鎮市區、詳細地址、郵遞區號（3 或 5 碼）。Schema 在 `src/lib/taiwan.ts`。
- 保留英文：品牌名 MORI Lifestyle Store、標語 Little Things, Better Days.（附中文副標）。日文只作裝飾性 eyebrow，**不可取代功能性文字**。
- 錯誤訊息必須告訴使用者「發生什麼」+「怎麼辦」。

---

## 10. 無障礙檢查清單

- [ ] 所有文字對比 ≥ 4.5:1（大字 ≥ 3:1）；pastel 背景上的文字使用 800/900 色階
- [ ] 焦點環：`outline: 3px solid var(--color-focus-ring); outline-offset: 2px`，僅 `:focus-visible`
- [ ] 互動目標 ≥ 44×44px（mobile）
- [ ] 圖片有意義的 `alt`；裝飾插畫 `aria-hidden`
- [ ] 表單 label 關聯、錯誤以 `aria-describedby` + `aria-invalid` 標示
- [ ] Drawer / Dialog focus trap 與 `Esc` 關閉，關閉後焦點返回觸發元素
- [ ] 購物車數量變更以 `aria-live` 公告
- [ ] 顏色不是唯一的資訊傳達方式（狀態 badge 有文字）
- [ ] `prefers-reduced-motion` 降級
- [ ] Skip to content 連結
- [ ] `lang` 屬性正確

---

## 11. 首頁結構（已實作）

| # | 區塊 | 元件 | 設計重點 |
|---|---|---|---|
| 1 | Announcement Bar | `components/layout/announcement-bar.tsx` | 柚子黃；3 則訊息輪播，hover/focus 暫停、明確的暫停鍵、reduced-motion 時不自動輪播（WCAG 2.2.2） |
| 2 | Header | `components/layout/header.tsx` | Sticky；捲動後縮高 + 毛玻璃；桌機 pill 導覽 + 內嵌搜尋；< 1024px 左側抽屜選單；購物車 badge 加購時彈跳 |
| 3 | Hero | `features/home/components/hero.tsx` | 左文右圖；`display` 標題 + 手繪波浪底線；右側 Moko + 漂浮的商品貼紙（純 CSS、`motion-safe`）；LCP 為文字 |
| 4 | Category | `category-section.tsx` | 每類一色的 tile + 原創分類插畫；手機橫向 scroll-snap、桌機 8 欄 |
| 5 | Featured | `featured-products.tsx` | **編輯式版面**：1 個 Spotlight + 2×2，而非整排相同卡片 |
| 6 | New Arrivals | `new-arrivals.tsx` + `carousel.tsx` | 原生 scroll-snap 輪播（觸控可滑、桌機箭頭）、藤色圓角底板 |
| 7 | Brand Story | `brand-story.tsx` | 天空藍波浪區塊；Moko 森林插畫 + 三個品牌價值 |
| 8 | Newsletter | `newsletter.tsx` + `features/newsletter/*` | 和菓子包裝般的扇貝邊卡片；RHF + Zod 驗證；成功狀態 Moko love |
| 9 | Footer | `components/layout/footer.tsx` | 抹茶綠波浪；三欄連結 + Moko 對話泡泡 |

## 12. 實作備忘（踩過的坑）

- **Stretched link 與疊層**：商品卡以標題連結的 `::after` 覆蓋整張卡。卡片內任何會建立 stacking context 的祖先（`isolate`、`translate`/`transform`）都會讓內部按鈕的 `z-10` 失效。因此 `ProductMedia` 不使用 `isolate`，hover 位移放在 `<article>` 本身。
- **`sr-only` 在橫向捲動容器中**：`position:absolute` 的 `sr-only` 若沒有定位祖先，會以頁面為基準撐出水平捲軸。捲動列表的 `<li>` 一律加 `relative`。
- **Tailwind v4 的 `translate-*` 使用 CSS `translate` 屬性**（不是 `transform`），keyframes 只能動 `transform`，兩者才不會互相覆蓋。
- **持久化 store 與 SSR**：Zustand `persist` 設 `skipHydration`，在 `AppProviders` mount 後 `rehydrate()`，避免 hydration mismatch。
- **動態 class 名稱**：插畫色彩對應表寫完整 class 字串（如 `stroke-sakura-500`），不可用字串拼接，否則 Tailwind 掃描不到。
