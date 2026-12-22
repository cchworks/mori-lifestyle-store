import type { CategoryIconKey } from "@/components/illustrations/category-icons";
import type { ArtKind, ArtTone } from "@/components/illustrations/product-art";

/** Card background tints — a deliberately small set to keep grids calm. */
export type MediaTint = "sakura" | "matcha" | "sora" | "yuzu" | "fuji" | "momo" | "mochi";

/** Row shape of `categories` (DATABASE_SCHEMA §4.2). */
export interface CategoryRow {
  slug: string;
  name: string;
  /** Short Japanese label used decoratively */
  jp: string;
  icon: CategoryIconKey;
  tint: MediaTint;
}

/** Category as returned by the catalog queries (with the live product count). */
export interface Category extends CategoryRow {
  productCount: number;
}

/** Product photo (product_images, Supabase Storage). The first one is the cover. */
export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
}

/** 商品規格（商品頁規格表） */
export interface ProductSpec {
  label: string;
  value: string;
}

/** Row shape of `product_variants`. Price and stock live here, never on the product. */
export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  /** Option value shown in the selector, e.g. 「M 25cm」; single-variant products use 「標準款」 */
  name: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  isDefault: boolean;
}

/**
 * Row shape of `products` without the trigger-maintained aggregates.
 * `art` is a stand-in for product_images until real photography exists.
 */
export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  rating: number;
  reviewCount: number;
  /** products.sold_count — drives 熱銷 sorting */
  soldCount: number;
  /** products.published_at (ISO 8601) — drives 最新上架 sorting */
  publishedAt: string;
  isNew?: boolean;
  isBestseller?: boolean;
  tint: MediaTint;
  art: { kind: ArtKind; tone: ArtTone; accent?: ArtTone; face?: boolean };
  /** Label of the variant option on the product page, e.g. 「尺寸」 */
  optionName?: string;
  /** 短描述（products.short_description），用於 Spotlight 等卡片 */
  blurb?: string;
  /** 商品描述（products.description） */
  description?: string;
  /** 商品特色重點 */
  features?: string[];
  /** 商品規格 */
  specs?: ProductSpec[];
  /** Photos, cover first; without photos the illustration (`art`) is shown */
  images?: ProductImage[];
}

/**
 * List projection: product row + aggregates derived from its variants
 * (mirrors the price_min / price_max / total_stock columns kept by DB triggers).
 */
export interface ProductSummary extends ProductRow {
  /** Display name of the product's category */
  categoryName: string;
  /** Lowest active variant price */
  price: number;
  /** compare_at_price of the lowest-priced variant, when it is on sale */
  compareAtPrice?: number;
  /** Highest variant price; equals `price` when all variants cost the same */
  priceMax: number;
  totalStock: number;
  variantCount: number;
  defaultVariantId: string;
}

/** Product page projection. */
export interface ProductDetail extends ProductSummary {
  category: CategoryRow;
  variants: ProductVariant[];
}

export const LOW_STOCK_THRESHOLD = 5;
