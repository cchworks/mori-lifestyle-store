import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";

/**
 * Postgres functions raise `MORI_*` messages (errcode P0001) for expected
 * failures; this maps them to stable codes and zh-TW copy. Anything else is
 * logged on the server and shown as a generic error.
 */
export type CheckoutErrorCode =
  | "INVALID_INPUT"
  | "SESSION_EXPIRED"
  | "INVALID_ITEMS"
  | "OUT_OF_STOCK"
  | "ADDRESS_NOT_FOUND"
  | "ADDRESS_LIMIT"
  | "INVALID_PICKUP"
  | "INVALID_NOTE"
  | "COUPON_NOT_FOUND"
  | "COUPON_INACTIVE"
  | "COUPON_MIN_SUBTOTAL"
  | "COUPON_USED_UP"
  | "COUPON_ALREADY_USED"
  | "ORDER_NOT_FOUND"
  | "ORDER_NOT_PAYABLE"
  | "ORDER_NOT_CANCELLABLE"
  | "UNKNOWN";

export interface DbError {
  code?: string;
  message: string;
  details?: string | null;
}

const KNOWN = new Set<string>([
  "UNAUTHENTICATED",
  "INVALID_ITEMS",
  "OUT_OF_STOCK",
  "ADDRESS_NOT_FOUND",
  "ADDRESS_LIMIT",
  "INVALID_PICKUP",
  "INVALID_NOTE",
  "COUPON_NOT_FOUND",
  "COUPON_INACTIVE",
  "COUPON_MIN_SUBTOTAL",
  "COUPON_USED_UP",
  "COUPON_ALREADY_USED",
  "ORDER_NOT_FOUND",
  "ORDER_NOT_PAYABLE",
  "ORDER_NOT_CANCELLABLE",
]);

/** `MORI_COUPON_USED_UP` → `COUPON_USED_UP`; unknown → null. */
export function moriCode(message: string | null | undefined): CheckoutErrorCode | null {
  const match = /^MORI_([A-Z_]+)$/.exec(message?.trim() ?? "");
  if (!match?.[1] || !KNOWN.has(match[1])) return null;
  return match[1] === "UNAUTHENTICATED" ? "SESSION_EXPIRED" : (match[1] as CheckoutErrorCode);
}

export function checkoutErrorMessage(code: CheckoutErrorCode, detail?: string | null): string {
  const e = t.checkout.errors;
  switch (code) {
    case "INVALID_INPUT":
      return e.invalidInput;
    case "SESSION_EXPIRED":
      return e.sessionExpired;
    case "INVALID_ITEMS":
      return e.invalidItems;
    case "OUT_OF_STOCK":
      return e.outOfStock;
    case "ADDRESS_NOT_FOUND":
      return e.addressNotFound;
    case "ADDRESS_LIMIT":
      return e.addressLimit;
    case "INVALID_PICKUP":
      return e.invalidPickup;
    case "INVALID_NOTE":
      return e.invalidNote;
    case "COUPON_NOT_FOUND":
      return e.couponNotFound;
    case "COUPON_INACTIVE":
      return e.couponInactive;
    case "COUPON_MIN_SUBTOTAL": {
      const min = Number(detail);
      return Number.isFinite(min) && min > 0 ? e.couponMinSubtotal(formatPrice(min)) : e.couponInactive;
    }
    case "COUPON_USED_UP":
      return e.couponUsedUp;
    case "COUPON_ALREADY_USED":
      return e.couponAlreadyUsed;
    case "ORDER_NOT_FOUND":
      return t.payment.errors.notFound;
    case "ORDER_NOT_PAYABLE":
      return t.payment.errors.notPayable;
    case "ORDER_NOT_CANCELLABLE":
      return t.payment.errors.notCancellable;
    case "UNKNOWN":
      return e.unknown;
  }
}

/** Maps a PostgREST error from an RPC; logs anything unexpected (never shown to the shopper). */
export function fromDbError(where: string, error: DbError): { code: CheckoutErrorCode; message: string } {
  const code = moriCode(error.message);
  if (code) return { code, message: checkoutErrorMessage(code, error.details) };
  if (error.code === "23514" && /addresses/.test(error.message)) {
    return { code: "INVALID_INPUT", message: checkoutErrorMessage("INVALID_INPUT") };
  }
  console.error(`[checkout] ${where}`, error.code, error.message);
  return { code: "UNKNOWN", message: checkoutErrorMessage("UNKNOWN") };
}
