import type { ProductRow } from "@/features/catalog/types";

/** What the browser stores for a guest cart: identity and quantity only — never prices. */
export interface CartItem {
  variantId: string;
  quantity: number;
}

/**
 * - ok: purchasable as requested
 * - adjusted: quantity was lowered to what is available / allowed
 * - out_of_stock: variant exists but has no stock
 * - unavailable: variant no longer sold (deleted, product unpublished)
 */
export type CartLineStatus = "ok" | "adjusted" | "out_of_stock" | "unavailable";

export interface QuotedCartLine {
  variantId: string;
  status: CartLineStatus;
  requestedQuantity: number;
  /** Quantity that will actually be charged (0 when not purchasable) */
  quantity: number;
  maxQuantity: number;
  unitPrice: number;
  compareAtPrice?: number;
  lineTotal: number;
  /** null when the variant is unavailable */
  product: {
    id: string;
    slug: string;
    name: string;
    variantName?: string;
    tint: ProductRow["tint"];
    art: ProductRow["art"];
    /** Cover photo only (server-chosen URL) */
    images?: { url: string; alt: string }[];
  } | null;
}

/** Server-computed cart totals (TWD integers). */
export interface CartQuote {
  lines: QuotedCartLine[];
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  freeShippingThreshold: number;
  /** True when at least one line is purchasable and none needs the shopper's attention */
  canCheckout: boolean;
}
