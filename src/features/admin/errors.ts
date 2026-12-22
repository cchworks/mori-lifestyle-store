import { t } from "@/lib/i18n";

/** Admin RPCs raise `MORI_*` messages; map them to stable codes and zh-TW copy. */
export type AdminErrorCode =
  | "FORBIDDEN"
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "SLUG_TAKEN"
  | "SKU_TAKEN"
  | "INVALID_VARIANTS"
  | "HAS_ORDERS"
  | "CATEGORY_NOT_FOUND"
  | "CATEGORY_HAS_PRODUCTS"
  | "INVALID_CATEGORY"
  | "STOCK_NEGATIVE"
  | "NO_CHANGE"
  | "INVALID_ADJUSTMENT"
  | "VARIANT_NOT_FOUND"
  | "INVALID_TRANSITION"
  | "TRACKING_REQUIRED"
  | "INVALID_NOTE"
  | "COUPON_CODE_TAKEN"
  | "COUPON_IN_USE"
  | "COUPON_LIMIT_TOO_LOW"
  | "INVALID_COUPON"
  | "CANNOT_CHANGE_SELF"
  | "LAST_ADMIN"
  | "UNKNOWN";

const MAP: Record<string, { code: AdminErrorCode; message: string }> = {
  MORI_FORBIDDEN: { code: "FORBIDDEN", message: t.admin.errors.forbidden },
  MORI_PRODUCT_NOT_FOUND: { code: "NOT_FOUND", message: t.admin.errors.notFound },
  MORI_SLUG_TAKEN: { code: "SLUG_TAKEN", message: t.admin.products.validation.slugTaken },
  MORI_SKU_TAKEN: { code: "SKU_TAKEN", message: t.admin.products.validation.skuTaken },
  MORI_INVALID_VARIANTS: { code: "INVALID_VARIANTS", message: t.admin.products.validation.defaultRequired },
  MORI_INVALID_PRODUCT: { code: "INVALID_INPUT", message: t.admin.errors.invalidInput },
  MORI_PRODUCT_HAS_ORDERS: { code: "HAS_ORDERS", message: t.admin.products.errors.hasOrders },
  MORI_CATEGORY_NOT_FOUND: { code: "CATEGORY_NOT_FOUND", message: t.admin.products.errors.categoryNotFound },
  MORI_CATEGORY_HAS_PRODUCTS: { code: "CATEGORY_HAS_PRODUCTS", message: t.admin.categories.errors.hasProducts },
  MORI_INVALID_CATEGORY: { code: "INVALID_CATEGORY", message: t.admin.categories.errors.invalid },
  MORI_STOCK_NEGATIVE: { code: "STOCK_NEGATIVE", message: t.admin.inventory.errors.negative },
  MORI_NO_CHANGE: { code: "NO_CHANGE", message: t.admin.inventory.errors.noChange },
  MORI_INVALID_ADJUSTMENT: { code: "INVALID_ADJUSTMENT", message: t.admin.inventory.errors.invalid },
  MORI_VARIANT_NOT_FOUND: { code: "VARIANT_NOT_FOUND", message: t.admin.inventory.errors.variantNotFound },
  MORI_ORDER_NOT_FOUND: { code: "NOT_FOUND", message: t.admin.orders.errors.notFound },
  MORI_INVALID_TRANSITION: { code: "INVALID_TRANSITION", message: t.admin.orders.errors.invalidTransition },
  MORI_TRACKING_REQUIRED: { code: "TRACKING_REQUIRED", message: t.admin.orders.validation.trackingInvalid },
  MORI_INVALID_NOTE: { code: "INVALID_NOTE", message: t.admin.orders.validation.noteTooLong },
  MORI_COUPON_NOT_FOUND: { code: "NOT_FOUND", message: t.admin.coupons.errors.notFound },
  MORI_COUPON_CODE_TAKEN: { code: "COUPON_CODE_TAKEN", message: t.admin.coupons.validation.codeTaken },
  MORI_COUPON_IN_USE: { code: "COUPON_IN_USE", message: t.admin.coupons.errors.inUse },
  MORI_COUPON_LIMIT_TOO_LOW: { code: "COUPON_LIMIT_TOO_LOW", message: t.admin.coupons.errors.limitTooLow },
  MORI_INVALID_COUPON: { code: "INVALID_COUPON", message: t.admin.coupons.errors.invalid },
  MORI_CANNOT_CHANGE_SELF: { code: "CANNOT_CHANGE_SELF", message: t.admin.users.errors.self },
  MORI_USER_NOT_FOUND: { code: "NOT_FOUND", message: t.admin.users.errors.notFound },
  MORI_LAST_ADMIN: { code: "LAST_ADMIN", message: t.admin.users.errors.lastAdmin },
};

export function fromAdminDbError(where: string, error: { code?: string; message: string }): { code: AdminErrorCode; message: string } {
  const known = MAP[error.message.trim()];
  if (known) return known;
  // RLS / privilege refusals: report as forbidden, never leak the DB text.
  if (error.code === "42501") return { code: "FORBIDDEN", message: t.admin.errors.forbidden };
  console.error(`[admin] ${where}`, error.code, error.message);
  return { code: "UNKNOWN", message: t.admin.errors.unknown };
}
