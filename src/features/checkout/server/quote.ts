import "server-only";

import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { checkoutErrorMessage, fromDbError, moriCode, type CheckoutErrorCode } from "../errors";
import { checkoutQuoteRequestSchema, type CheckoutItems } from "../schemas";
import type { CheckoutLine, CheckoutQuote } from "../types";

/** Shape of quote_checkout's jsonb (see the orders migration). Parsed, never trusted blindly. */
const mediaSchema = z.object({
  tint: z.string(),
  art: z.object({ kind: z.string(), tone: z.string(), accent: z.string().optional(), face: z.boolean().optional() }),
});
const rpcQuoteSchema = z.object({
  lines: z.array(
    z.object({
      variant_id: z.string(),
      product_slug: z.string().nullable(),
      product_name: z.string().nullable(),
      variant_name: z.string().nullable(),
      media: mediaSchema.nullable(),
      quantity: z.number().int(),
      unit_price: z.number().int().nullable(),
      compare_at_price: z.number().int().nullable(),
      stock: z.number().int(),
      status: z.enum(["ok", "insufficient_stock", "unavailable"]),
      line_total: z.number().int(),
    }),
  ),
  subtotal: z.number().int(),
  discount_total: z.number().int(),
  shipping_fee: z.number().int(),
  total: z.number().int(),
  free_shipping_threshold: z.number().int(),
  coupon: z.object({ code: z.string(), applied: z.boolean(), error: z.string().nullable(), min_subtotal: z.number().int().nullable() }).nullable(),
  can_place: z.boolean(),
});

type RpcQuote = z.infer<typeof rpcQuoteSchema>;

/** Lines come back sorted by id; show them in the shopper's cart order. */
export function toCheckoutQuote(raw: RpcQuote, items: CheckoutItems, shippingMethod: CheckoutQuote["shippingMethod"]): CheckoutQuote {
  const order = new Map(items.map((i, index) => [i.variantId, index]));
  const lines: CheckoutLine[] = raw.lines
    .map((l) => ({
      variantId: l.variant_id,
      status: l.status,
      quantity: l.quantity,
      unitPrice: l.unit_price ?? 0,
      compareAtPrice: l.compare_at_price != null && l.unit_price != null && l.compare_at_price > l.unit_price ? l.compare_at_price : null,
      stock: Math.max(0, l.stock),
      lineTotal: l.line_total,
      product:
        l.product_slug && l.product_name && l.media
          ? {
              slug: l.product_slug,
              name: l.product_name,
              variantName: l.variant_name,
              // tint / art come from our own catalog rows; the UI has fallbacks for unknown keys.
              tint: l.media.tint as NonNullable<CheckoutLine["product"]>["tint"],
              art: l.media.art as NonNullable<CheckoutLine["product"]>["art"],
            }
          : null,
    }))
    .sort((a, b) => (order.get(a.variantId) ?? 0) - (order.get(b.variantId) ?? 0));

  const couponCode = raw.coupon ? moriCode(raw.coupon.error) : null;
  return {
    lines,
    subtotal: raw.subtotal,
    discountTotal: raw.discount_total,
    shippingFee: raw.shipping_fee,
    total: raw.total,
    freeShippingThreshold: raw.free_shipping_threshold,
    shippingMethod,
    coupon: raw.coupon
      ? {
          code: raw.coupon.code,
          applied: raw.coupon.applied,
          message: raw.coupon.applied ? null : checkoutErrorMessage(couponCode ?? "COUPON_NOT_FOUND", raw.coupon.min_subtotal?.toString()),
        }
      : null,
    canPlace: raw.can_place,
  };
}

/** Prices the checkout in Postgres (quote_checkout) for the signed-in member. */
export async function getCheckoutQuote(input: unknown): Promise<ActionResult<CheckoutQuote, CheckoutErrorCode>> {
  const parsed = checkoutQuoteRequestSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", checkoutErrorMessage("INVALID_INPUT"));
  const { items, shippingMethod, couponCode } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quote_checkout", {
    p_items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    p_shipping_method: shippingMethod,
    ...(couponCode ? { p_coupon_code: couponCode } : {}),
  });
  if (error) {
    const mapped = fromDbError("quote_checkout", error);
    return fail(mapped.code, mapped.message);
  }

  const raw = rpcQuoteSchema.safeParse(data);
  if (!raw.success) {
    console.error("[checkout] unexpected quote_checkout shape", z.flattenError(raw.error));
    return fail("UNKNOWN", checkoutErrorMessage("UNKNOWN"));
  }
  return ok(toCheckoutQuote(raw.data, items, shippingMethod));
}
