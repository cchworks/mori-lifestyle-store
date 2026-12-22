import type { ProductRow } from "@/features/catalog/types";
import type { ShippingMethod } from "./schemas";

export type CheckoutLineStatus = "ok" | "insufficient_stock" | "unavailable";

/** One line of the database quote (quote_checkout). Amounts are TWD integers. */
export interface CheckoutLine {
  variantId: string;
  status: CheckoutLineStatus;
  quantity: number;
  unitPrice: number;
  compareAtPrice: number | null;
  stock: number;
  lineTotal: number;
  /** null when the variant no longer exists */
  product: {
    slug: string;
    name: string;
    variantName: string | null;
    tint: ProductRow["tint"];
    art: ProductRow["art"];
  } | null;
}

export interface CheckoutCoupon {
  code: string;
  applied: boolean;
  /** User-facing reason when not applied */
  message: string | null;
}

/** Totals exactly as Postgres computed them — the client adds nothing up. */
export interface CheckoutQuote {
  lines: CheckoutLine[];
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  total: number;
  freeShippingThreshold: number;
  shippingMethod: ShippingMethod;
  coupon: CheckoutCoupon | null;
  canPlace: boolean;
}

/** Row of the member's address book. */
export interface SavedAddress {
  id: string;
  recipientName: string;
  phone: string;
  postalCode: string;
  city: string;
  district: string;
  addressLine: string;
  isDefault: boolean;
}

export interface PlacedOrder {
  orderId: string;
  orderNumber: string;
  total: number;
}
