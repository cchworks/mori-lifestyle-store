import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon, type CategoryIconKey } from "@/components/illustrations/category-icons";
import { Cloud, Heart, LeafMark, SakuraFlower, Sparkle, Squiggle } from "@/components/illustrations/decorations";
import { Moko, type MokoMood } from "@/components/illustrations/moko";
import { ProductArt, type ArtKind } from "@/components/illustrations/product-art";
import { Container, Highlight, SectionHeading } from "@/components/layout/section";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, FormField, Input, Select, Textarea } from "@/components/ui/input";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { ProductCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { MokoLoader, Spinner } from "@/components/ui/spinner";
import { ProductCard } from "@/features/catalog/components/product-card";
import { listAllProducts } from "@/features/catalog/queries";
import { FreeShippingProgress } from "@/features/cart/components/free-shipping-progress";
import {
  CartDrawerDemo,
  LoadingButtonDemo,
  ModalDemo,
  DropdownMenuDemo,
  StepperDemo,
  Swatch,
  TaiwanAddressDemo,
  ToastDemo,
} from "@/features/styleguide/demos";
import { formatDate, formatDateTime, formatMobile, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { ArrowRight, Heart as HeartIcon, Search, ShoppingBag } from "lucide-react";

export const metadata: Metadata = {
  title: "設計系統",
  description: "MORI 介面設計系統：設計 token、元件與使用模式。",
  robots: { index: false },
};

const sections = [
  ["colors", "色彩"],
  ["typography", "字體排印"],
  ["spacing", "間距"],
  ["radius", "圓角"],
  ["shadows", "陰影"],
  ["buttons", "按鈕"],
  ["inputs", "表單欄位"],
  ["formats", "台灣格式"],
  ["product-cards", "商品卡片"],
  ["navigation", "導覽"],
  ["modal", "對話視窗與選單"],
  ["toast", "通知訊息"],
  ["loading", "載入狀態"],
  ["empty", "空狀態"],
  ["illustration", "插畫系統"],
] as const;

// Literal class names so Tailwind generates them.
const palettes: { name: string; jp: string; role: string; swatches: [string, string][] }[] = [
  {
    name: "Sakura", jp: "櫻", role: "主色：主要按鈕、強調、愛心",
    swatches: [["50", "bg-sakura-50"], ["100", "bg-sakura-100"], ["200", "bg-sakura-200"], ["300", "bg-sakura-300"], ["400", "bg-sakura-400"], ["500", "bg-sakura-500"], ["600", "bg-sakura-600"], ["700", "bg-sakura-700"], ["800", "bg-sakura-800"], ["900", "bg-sakura-900"]],
  },
  {
    name: "Matcha", jp: "抹茶", role: "成功、現貨供應、森林意象",
    swatches: [["50", "bg-matcha-50"], ["100", "bg-matcha-100"], ["200", "bg-matcha-200"], ["300", "bg-matcha-300"], ["400", "bg-matcha-400"], ["500", "bg-matcha-500"], ["600", "bg-matcha-600"], ["700", "bg-matcha-700"], ["800", "bg-matcha-800"], ["900", "bg-matcha-900"]],
  },
  {
    name: "Sora", jp: "空", role: "提示、焦點框、沉靜區塊",
    swatches: [["50", "bg-sora-50"], ["100", "bg-sora-100"], ["200", "bg-sora-200"], ["300", "bg-sora-300"], ["400", "bg-sora-400"], ["500", "bg-sora-500"], ["600", "bg-sora-600"], ["700", "bg-sora-700"], ["800", "bg-sora-800"], ["900", "bg-sora-900"]],
  },
  {
    name: "Yuzu", jp: "柚子", role: "促銷、評分星星、公告列",
    swatches: [["50", "bg-yuzu-50"], ["100", "bg-yuzu-100"], ["200", "bg-yuzu-200"], ["300", "bg-yuzu-300"], ["400", "bg-yuzu-400"], ["500", "bg-yuzu-500"], ["600", "bg-yuzu-600"], ["700", "bg-yuzu-700"], ["800", "bg-yuzu-800"], ["900", "bg-yuzu-900"]],
  },
  {
    name: "Fuji", jp: "藤", role: "輔助色：新品、季節企劃",
    swatches: [["50", "bg-fuji-50"], ["100", "bg-fuji-100"], ["200", "bg-fuji-200"], ["300", "bg-fuji-300"], ["400", "bg-fuji-400"], ["500", "bg-fuji-500"], ["600", "bg-fuji-600"], ["700", "bg-fuji-700"], ["800", "bg-fuji-800"], ["900", "bg-fuji-900"]],
  },
  {
    name: "Momo", jp: "桃", role: "暖色點綴、插畫",
    swatches: [["50", "bg-momo-50"], ["100", "bg-momo-100"], ["200", "bg-momo-200"], ["300", "bg-momo-300"], ["400", "bg-momo-400"], ["500", "bg-momo-500"], ["600", "bg-momo-600"], ["700", "bg-momo-700"], ["800", "bg-momo-800"], ["900", "bg-momo-900"]],
  },
  {
    name: "Mochi & Ink", jp: "餅・墨", role: "暖色中性色，不使用純白與純黑",
    swatches: [["mochi-50", "bg-mochi-50"], ["mochi-100", "bg-mochi-100"], ["mochi-200", "bg-mochi-200"], ["mochi-300", "bg-mochi-300"], ["mochi-400", "bg-mochi-400"], ["ink-400", "bg-ink-400"], ["ink-500", "bg-ink-500"], ["ink-600", "bg-ink-600"], ["ink-800", "bg-ink-800"], ["ink-900", "bg-ink-900"]],
  },
];

const semantic: [string, string, string][] = [
  ["canvas", "bg-canvas", "頁面背景"],
  ["surface", "bg-surface", "卡片、輸入框"],
  ["surface-muted", "bg-surface-muted", "淡色區塊"],
  ["line", "bg-line", "分隔線"],
  ["fg", "bg-fg", "內文文字"],
  ["fg-muted", "bg-fg-muted", "次要文字"],
  ["primary", "bg-primary", "主要按鈕（白字 5.1:1）"],
  ["primary-soft", "bg-primary-soft", "柔和按鈕、標籤"],
  ["focus", "bg-focus", "焦點框"],
  ["success", "bg-success", "成功文字"],
  ["warning", "bg-warning", "警示文字"],
  ["danger", "bg-danger", "錯誤、刪除"],
];

const typeScale = [
  ["display", "text-display", "Little things, better days.", "Nunito 900（英文標語）· 40→68px"],
  ["h1", "text-h1", "一座裝滿好東西的小森林", "Noto Sans TC 900 · 30→40px · 行高 1.3"],
  ["h2", "text-h2", "MORI 店員們的私心愛用", "Noto Sans TC 900 · 24→32px · 行高 1.35"],
  ["h3", "text-h3", "麻糬兔兔絨毛娃娃", "Noto Sans TC 700 · 17→20px"],
  ["body-lg", "text-body-lg", "精選日系手帳文具、杯子餐具、香氛與療癒小物。", "Noto Sans TC 400 · 18px · 行高 1.8"],
  ["body", "text-body", "軟綿綿、抱起來像剛做好的麻糬，連續三季穩坐人氣冠軍。", "Noto Sans TC 400 · 16px · 行高 1.75"],
  ["body-sm", "text-body-sm", "運費與折扣將於結帳時計算。", "Noto Sans TC 400–700 · 14px · 行高 1.65"],
  ["caption", "text-caption", "新品・熱銷・僅剩 3 件", "Noto Sans TC 700 · 12px"],
] as const;

const spacing = [
  ["1", "w-1", "4px"], ["2", "w-2", "8px"], ["3", "w-3", "12px"], ["4", "w-4", "16px"], ["6", "w-6", "24px"],
  ["8", "w-8", "32px"], ["12", "w-12", "48px"], ["16", "w-16", "64px"], ["24", "w-24", "96px"],
] as const;

const radii = [
  ["xs", "rounded-xs", "6px", "對話泡泡尾巴"],
  ["sm", "rounded-sm", "10px", "核取方塊"],
  ["md", "rounded-md", "14px", "輸入框、小商品圖"],
  ["lg", "rounded-lg", "20px", "商品圖、通知"],
  ["xl", "rounded-xl", "28px", "視窗、抽屜、分類卡"],
  ["2xl", "rounded-2xl", "40px", "大型面板"],
  ["full", "rounded-full", "9999px", "按鈕、標籤"],
] as const;

const shadows = [
  ["soft", "shadow-soft", "卡片靜止"],
  ["lift", "shadow-lift", "卡片滑過"],
  ["sticker", "shadow-sticker", "描邊貼紙、次要按鈕"],
  ["pop", "shadow-pop", "主要按鈕（實心偏移）"],
  ["overlay", "shadow-overlay", "抽屜、遮罩層"],
] as const;

const moods: MokoMood[] = ["happy", "wave", "love", "sleepy", "confused", "lost"];
const artKinds: ArtKind[] = ["mug", "notebook", "washi", "stickers", "pen", "candle", "diffuser", "storage", "tote", "pouch", "plush", "bowl"];
const icons: CategoryIconKey[] = ["notebook", "tape", "stationery", "scents", "kitchen", "storage", "bags", "plush", "seasonal"];

const SAMPLE_DATE = "2026-12-21T06:05:00Z";

function Block({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t-2 border-dashed border-line pt-10">
      <h2 id={`${id}-h`} className="text-h2 font-extrabold">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-2xl text-body text-fg-muted">{intro}</p>}
      <div className="mt-6 flex flex-col gap-8">{children}</div>
    </section>
  );
}

function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-caption font-extrabold tracking-[0.08em] text-fg-muted uppercase">{title}</h3>
      {children}
    </div>
  );
}

export default async function StyleguidePage() {
  const products = await listAllProducts();
  // Non-null: the static mock catalogue always contains one product for each of these cases.
  const sale = products.find((p) => p.compareAtPrice)!;
  const low = products.find((p) => p.totalStock > 0 && p.totalStock <= 5 && !p.compareAtPrice)!;
  const soldOut = products.find((p) => p.totalStock === 0)!;
  const multi = products.find((p) => p.variantCount > 1 && p.isNew)!;

  return (
    <Container className="py-10 md:py-14">
      <SectionHeading
        eyebrow={{ jp: "デザイン", label: "設計系統", tone: "fuji" }}
        title={
          <>
            MORI <Highlight className="stroke-fuji-400">UI 元件庫</Highlight>
          </>
        }
        description="可愛，但有質感。這裡收錄全站共用的設計 token、元件與使用模式，所有互動範例都可以直接操作。"
      />

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="設計系統章節" className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <ul className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-0.5 lg:px-0">
            {sections.map(([id, label], i) => (
              <li key={id} className="shrink-0">
                <a href={`#${id}`} className="flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-body-sm font-bold whitespace-nowrap text-fg shadow-soft hover:bg-sakura-100 lg:bg-transparent lg:shadow-none">
                  <span className="text-caption text-fg-subtle tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-14">
          <Block id="colors" title="1・色彩" intro="六組以日本季節與和菓子命名的粉彩色，加上暖色中性色。粉彩只用於背景與插畫，文字一律使用 700–900 深色階；所有文字配色皆由 scripts/check-contrast.mjs 驗證符合 WCAG AA。">
            {palettes.map((p) => (
              <Sub key={p.name} title={`${p.name} ${p.jp}：${p.role}`}>
                <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
                  {p.swatches.map(([label, cls]) => (
                    <Swatch key={cls} className={cls} name={label} />
                  ))}
                </div>
              </Sub>
            ))}
            <Sub title="語意 token：元件只能使用這一層">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {semantic.map(([name, cls, use]) => (
                  <div key={name}>
                    <Swatch className={cls} name={name} />
                    <p className="text-caption text-fg-muted">{use}</p>
                  </div>
                ))}
              </div>
            </Sub>
          </Block>

          <Block id="typography" title="2・字體排印" intro="中文與內文使用 Noto Sans TC；標題中的英數字使用圓潤的 Nunito。中文字面較飽滿，因此標題略縮小、行高加大，字距改為正值，並開啟避頭尾（標點不會出現在行首）。">
            <ul className="flex flex-col divide-y-2 divide-dashed divide-line rounded-xl bg-surface px-5 shadow-soft">
              {typeScale.map(([token, cls, sample, spec]) => (
                <li key={token} className="grid gap-1 py-4 md:grid-cols-[160px_1fr] md:items-baseline md:gap-6">
                  <div>
                    <p className="font-mono text-body-sm font-bold">{token}</p>
                    <p className="text-caption text-fg-muted">{spec}</p>
                  </div>
                  <p
                    lang={token === "display" ? "en" : undefined}
                    className={`${cls} ${token === "caption" ? "font-bold" : ""} ${["display", "h1", "h2", "h3"].includes(token) ? "font-display font-extrabold text-fg-strong" : ""} min-w-0 wrap-break-word`}
                  >
                    {sample}
                  </p>
                </li>
              ))}
            </ul>
          </Block>

          <Block id="spacing" title="3・間距" intro="以 4px 為基準。元件內部使用 2–6，版面使用 8–24；區塊上下間距手機 48px、桌機 64–80px。">
            <ul className="flex flex-col gap-2.5">
              {spacing.map(([step, cls, px]) => (
                <li key={step} className="flex items-center gap-4">
                  <span className="w-10 font-mono text-body-sm font-bold">{step}</span>
                  <span className={`${cls} h-5 rounded-xs bg-sakura-300`} />
                  <span className="text-body-sm text-fg-muted">{px}</span>
                </li>
              ))}
            </ul>
          </Block>

          <Block id="radius" title="4・圓角" intro="圓角就是品牌。所有可互動元素都沒有尖角，面積越大的元素圓角越大。">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
              {radii.map(([name, cls, px, use]) => (
                <div key={name} className="flex flex-col gap-2">
                  <div className={`${cls} aspect-square border-2 border-ink-800 bg-yuzu-200`} />
                  <p className="text-body-sm font-bold">
                    {name} <span className="font-normal text-fg-muted">· {px}</span>
                  </p>
                  <p className="text-caption text-fg-muted">{use}</p>
                </div>
              ))}
            </div>
          </Block>

          <Block id="shadows" title="5・陰影" intro="兩種陰影：暖色調的柔和模糊陰影代表「層次」，實心偏移的「貼紙陰影」代表「可以按」。不使用灰色或生硬的陰影。">
            <div className="grid grid-cols-2 gap-6 rounded-xl bg-surface-muted p-6 sm:grid-cols-3 lg:grid-cols-5">
              {shadows.map(([name, cls, use]) => (
                <div key={name} className="flex flex-col gap-3">
                  <div className={`${cls} grid aspect-4/3 place-items-center rounded-lg bg-surface ${name === "sticker" ? "border-2 border-ink-800" : ""} ${name === "pop" ? "bg-primary" : ""}`} />
                  <p className="text-body-sm font-bold">
                    {name} <span className="block text-caption font-normal text-fg-muted">{use}</span>
                  </p>
                </div>
              ))}
            </div>
          </Block>

          <Block id="buttons" title="6・按鈕" intro="「麻糬按壓」：實心偏移陰影，滑過時上浮 1px、按下時下沉 3px。純 CSS 實作，回饋即時、不會延遲點擊。膠囊造型，md 尺寸以上觸控區至少 44px。">
            <Sub title="樣式">
              <div className="flex flex-wrap items-center gap-4">
                <Button>{t.product.addToCart}</Button>
                <Button variant="secondary">{t.product.buyNow}</Button>
                <Button variant="soft">加入收藏</Button>
                <Button variant="ghost">取消</Button>
                <Button variant="danger">刪除</Button>
                <Button variant="link">查看更多</Button>
              </div>
            </Sub>
            <Sub title="尺寸與圖示">
              <div className="flex flex-wrap items-center gap-4">
                <Button size="sm">小按鈕</Button>
                <Button size="md">
                  <ShoppingBag /> {t.product.addToCart}
                </Button>
                <Button size="lg">
                  {t.cart.checkout} <ArrowRight />
                </Button>
                <IconButton label={t.search.label} variant="secondary">
                  <Search />
                </IconButton>
                <IconButton label="加入收藏" variant="soft">
                  <HeartIcon />
                </IconButton>
                <IconButton label={`${t.search.label}（小）`} size="icon-sm">
                  <Search />
                </IconButton>
              </div>
            </Sub>
            <Sub title="狀態">
              <div className="flex flex-wrap items-center gap-4">
                <LoadingButtonDemo />
                <Button loading>處理中</Button>
                <Button disabled>{t.product.outOfStock}</Button>
                <Button variant="secondary" disabled>
                  無法使用
                </Button>
              </div>
            </Sub>
          </Block>

          <Block id="inputs" title="7・表單欄位" intro="2px 邊框對比 3.7:1（符合 WCAG 1.4.11）。聚焦時邊框轉為櫻色並帶柔和光暈；錯誤訊息同時以顏色、圖示與文字呈現，並透過 aria-describedby 與欄位連結。">
            <div className="grid gap-6 rounded-xl bg-surface p-6 shadow-soft md:grid-cols-2">
              <FormField label="暱稱" hint="會顯示在你的評價上。">
                {(f) => <Input placeholder="小美" {...f} />}
              </FormField>
              <FormField label={t.home.newsletter.emailLabel} required error={t.validation.emailInvalid}>
                {(f) => <Input type="email" defaultValue="hana@" {...f} />}
              </FormField>
              <FormField label="禮物包裝顏色">
                {(f) => (
                  <Select defaultValue="sakura" {...f}>
                    <option value="sakura">櫻花粉</option>
                    <option value="matcha">抹茶綠</option>
                    <option value="sora">晴空藍</option>
                  </Select>
                )}
              </FormField>
              <FormField label="折扣碼">{(f) => <Input placeholder="目前尚未開放" disabled {...f} />}</FormField>
              <FormField label="禮物卡片留言" hint="最多 200 字。" className="md:col-span-2">
                {(f) => <Textarea placeholder="生日快樂！♡" {...f} />}
              </FormField>
              <div className="flex flex-wrap gap-6 md:col-span-2">
                <Checkbox label="需要禮物包裝" defaultChecked />
                <Checkbox label="訂閱森林來信電子報" />
              </div>
            </div>
            <Sub title="台灣收件資訊（送出可測試驗證）">
              <TaiwanAddressDemo />
            </Sub>
            <Sub title={t.quantity.label}>
              <StepperDemo />
            </Sub>
          </Block>

          <Block id="formats" title="8・台灣格式" intro="語系 zh-TW、時區 Asia/Taipei、幣別新台幣。所有金額與日期一律透過 src/lib/format.ts 的 Intl 格式化工具輸出。">
            <dl className="grid gap-px overflow-hidden rounded-xl bg-line shadow-soft sm:grid-cols-2">
              {[
                ["金額", `${formatPrice(280)}　${formatPrice(1280)}`],
                ["日期", formatDate(SAMPLE_DATE)],
                ["日期時間", formatDateTime(SAMPLE_DATE)],
                ["手機號碼", formatMobile("0912345678")],
              ].map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 bg-surface px-5 py-4">
                  <dt className="text-body-sm font-bold text-fg-muted">{label}</dt>
                  <dd className="font-display font-extrabold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block id="product-cards" title="9・商品卡片" intro="商品圖固定 4:5 並放在粉彩底色上，讓每個網格都整齊對齊。最多兩個貼紙標籤；整張卡是一個連結，收藏與快速加入購物車按鈕位於其上層。">
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
              {[
                { product: sale, label: "特價" },
                { product: low, label: "庫存不多" },
                { product: multi, label: "多款可選" },
                { product: soldOut, label: t.product.outOfStock },
              ].map(({ product, label }) => (
                <li key={label} className="flex flex-col gap-2">
                  <p className="text-caption font-extrabold tracking-[0.08em] text-fg-muted">{label}</p>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
            <Sub title="卡片元素">
              <div className="flex flex-wrap items-center gap-6 rounded-xl bg-surface p-6 shadow-soft">
                <div className="flex flex-wrap gap-2">
                  <Badge tone="fuji">{t.product.newBadge}</Badge>
                  <Badge tone="yuzu">{t.product.discountBadge("8")}</Badge>
                  <Badge tone="sakura">{t.product.bestSellerBadge}</Badge>
                  <Badge tone="matcha">{t.product.inStock}</Badge>
                  <Badge tone="sora">預購</Badge>
                  <Badge tone="ink">{t.product.outOfStock}</Badge>
                  <Badge tone="fuji" sticker className="-rotate-3">
                    貼紙樣式
                  </Badge>
                </div>
                <Rating value={4.8} count={86} size="md" />
                <Price amount={480} compareAt={600} size="lg" />
                <FreeShippingProgress subtotal={880} className="w-full max-w-sm" />
              </div>
            </Sub>
          </Block>

          <Block id="navigation" title="10・導覽" intro="上方即為實際運作的導覽：可暫停的輪播公告列（WCAG 2.2.2）、捲動後縮小的置頂頁首、桌機膠囊選單與內嵌搜尋，1024px 以下改為側滑選單。第一次按 Tab 會出現「跳到主要內容」連結。">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl bg-surface p-5 shadow-soft">
                <h3 className="font-display font-extrabold">區塊標題</h3>
                <p className="mt-1 text-body-sm text-fg-muted">日文裝飾小標 + 中文小標 + 手繪底線標題 + 箭頭連結。</p>
                <div className="mt-5 rounded-lg bg-canvas p-4">
                  <SectionHeading
                    eyebrow={{ jp: t.home.newArrivals.eyebrowJp, label: t.home.newArrivals.eyebrow, tone: "fuji" }}
                    title={
                      <>
                        {t.home.newArrivals.titleBefore}
                        <Highlight className="stroke-fuji-400">{t.home.newArrivals.titleHighlight}</Highlight>
                      </>
                    }
                    action={{ label: t.common.viewAll, href: "/products" }}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-soft">
                <h3 className="font-display font-extrabold">麵包屑</h3>
                <nav aria-label={t.nav.breadcrumb}>
                  <ol className="flex flex-wrap items-center gap-1.5 text-body-sm">
                    <li>
                      <Link href="/" className="text-fg-muted hover:text-primary">
                        {t.nav.home}
                      </Link>
                    </li>
                    <li aria-hidden className="text-ink-300">/</li>
                    <li>
                      <Link href="/categories/healing-goods" className="text-fg-muted hover:text-primary">
                        療癒小物
                      </Link>
                    </li>
                    <li aria-hidden className="text-ink-300">/</li>
                    <li aria-current="page" className="font-bold text-fg-strong">
                      麻糬兔兔絨毛娃娃
                    </li>
                  </ol>
                </nav>
                <h3 className="mt-2 font-display font-extrabold">{t.cart.title}</h3>
                <CartDrawerDemo />
              </div>
            </div>
          </Block>

          <Block id="modal" title="11・對話視窗與選單" intro="描邊貼紙卡片搭配實心陰影。手機版貼齊底部（方便單手操作），桌機置中。由 Radix 處理焦點鎖定、Esc 關閉、背景捲動鎖定與焦點返回。下拉選單用於後台列表的列操作，可用方向鍵移動、Esc 關閉。">
            <ModalDemo />
            <h3 className="mt-8 mb-3 font-display font-extrabold">下拉選單</h3>
            <DropdownMenuDemo />
          </Block>

          <Block id="toast" title="12・通知訊息" intro="由 Moko 的表情傳達語氣。使用 polite 即時區域朗讀，4.5 秒後自動消失，滑過或聚焦時暫停，最多同時顯示三則，可附帶動作按鈕。">
            <ToastDemo />
          </Block>

          <Block id="loading" title="13・載入狀態" intro="骨架畫面與實際版面一致（不造成版面位移），搭配粉彩閃光效果；整區載入時由 Moko 跳躍示意；按鈕載入時維持原寬度。">
            <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
              <div role="status" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <span className="sr-only">{t.product.loadingProducts}</span>
                <ProductCardSkeleton />
                <ProductCardSkeleton />
                <div className="hidden sm:block">
                  <ProductCardSkeleton />
                </div>
              </div>
              <div className="flex flex-col gap-6 rounded-xl bg-surface p-5 shadow-soft">
                <MokoLoader label="正在收集小美好…" className="py-4" />
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
                <div className="flex items-center gap-3 text-body-sm text-fg-muted">
                  <Spinner label={t.common.saving} /> 行內載入圖示
                </div>
              </div>
            </div>
          </Block>

          <Block id="empty" title="14・空狀態" intro="不留死路：Moko + 發生了什麼 + 一個明確的下一步。">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-surface px-4 shadow-soft">
                <EmptyState
                  size="sm"
                  mood="sleepy"
                  title={t.cart.emptyTitle}
                  description={t.cart.emptyBody}
                  action={<Button size="sm">{t.cart.startShopping}</Button>}
                />
              </div>
              <div className="rounded-xl bg-surface px-4 shadow-soft">
                <EmptyState
                  size="sm"
                  mood="confused"
                  title="找不到「茶壺」相關商品"
                  description="試試看較短的關鍵字，或逛逛「馬克杯・餐具」分類。"
                  action={
                    <Button size="sm" variant="secondary">
                      清除篩選條件
                    </Button>
                  }
                />
              </div>
              <div className="rounded-xl bg-surface px-4 shadow-soft">
                <EmptyState
                  size="sm"
                  mood="love"
                  title="還沒有收藏的商品"
                  description="看到喜歡的商品，點一下愛心就會出現在這裡。"
                  action={
                    <Button size="sm" variant="soft">
                      逛逛熱銷商品
                    </Button>
                  }
                />
              </div>
            </div>
          </Block>

          <Block id="illustration" title="插畫系統" intro="全站統一的原創風格：平塗粉彩、暖墨色描邊、圓角轉折，適度加上小臉增添可愛感。裝飾圖案皆設為 aria-hidden，且不會壓在文字下方。">
            <Sub title="Moko 吉祥物表情">
              <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
                {moods.map((m) => (
                  <div key={m} className="flex flex-col items-center gap-2 rounded-lg bg-surface p-3 shadow-soft">
                    <Moko mood={m} className="w-20" />
                    <span className="font-mono text-caption">{m}</span>
                  </div>
                ))}
              </div>
            </Sub>
            <Sub title="商品插畫（暫代商品照片，4:5）">
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {artKinds.map((k, i) => (
                  <div key={k} className="flex flex-col items-center gap-1">
                    <div className={`aspect-4/5 w-full rounded-md ${["bg-sakura-100", "bg-sora-100", "bg-matcha-100", "bg-yuzu-100", "bg-fuji-100", "bg-momo-100"][i % 6]}`}>
                      <ProductArt kind={k} tone={(["sakura", "sora", "matcha", "yuzu", "fuji", "momo"] as const)[i % 6]} />
                    </div>
                    <span className="font-mono text-caption">{k}</span>
                  </div>
                ))}
              </div>
            </Sub>
            <Sub title="分類圖示與裝飾">
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-surface p-5 shadow-soft">
                {icons.map((i) => (
                  <CategoryIcon key={i} name={i} className="size-14" />
                ))}
                <span className="mx-2 h-10 w-0.5 bg-line" aria-hidden />
                <Sparkle />
                <SakuraFlower />
                <Heart />
                <LeafMark className="size-7" />
                <Cloud className="w-16 fill-sora-100" />
                <Squiggle className="w-24" />
              </div>
            </Sub>
          </Block>
        </div>
      </div>
    </Container>
  );
}
