"use server";

import { getPurchasableVariants } from "@/features/catalog/inventory";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { t } from "@/lib/i18n";
import { addToCartSchema, updateCartItemSchema } from "./schemas";
import { maxPurchasable } from "./utils/quote";

export type CartErrorCode = "INVALID_INPUT" | "NOT_FOUND" | "OUT_OF_STOCK" | "LIMIT_REACHED";

export interface CartItemDecision {
  variantId: string;
  /** Quantity the cart should hold after this change */
  quantity: number;
  maxQuantity: number;
  /** True when the server lowered the requested quantity */
  adjusted: boolean;
}

/**
 * Guest cart (Phase 2): the browser keeps the items, the server decides what
 * is allowed. Inputs are re-parsed here no matter what the client checked,
 * and prices are never accepted. After login (Phase 3) these actions also
 * write `cart_items` through an RLS-protected RPC.
 */
export async function addToCartAction(input: unknown): Promise<ActionResult<CartItemDecision, CartErrorCode>> {
  const parsed = addToCartSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", t.cart.errors.invalid);
  const { variantId, quantity, currentQuantity } = parsed.data;

  const variant = (await getPurchasableVariants([variantId])).get(variantId);
  if (!variant) return fail("NOT_FOUND", t.cart.errors.notFound);

  const max = maxPurchasable(variant.stock);
  if (max === 0) return fail("OUT_OF_STOCK", t.cart.errors.outOfStock(variant.productName));
  if (currentQuantity >= max) return fail("LIMIT_REACHED", t.cart.errors.limitReached(max));

  const requested = currentQuantity + quantity;
  const allowed = Math.min(requested, max);
  return ok({ variantId, quantity: allowed, maxQuantity: max, adjusted: allowed < requested });
}

export async function updateCartItemAction(input: unknown): Promise<ActionResult<CartItemDecision, CartErrorCode>> {
  const parsed = updateCartItemSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", t.cart.errors.invalid);
  const { variantId, quantity } = parsed.data;

  const variant = (await getPurchasableVariants([variantId])).get(variantId);
  if (!variant) return fail("NOT_FOUND", t.cart.errors.notFound);

  const max = maxPurchasable(variant.stock);
  if (max === 0) return fail("OUT_OF_STOCK", t.cart.errors.outOfStock(variant.productName));

  const allowed = Math.min(quantity, max);
  return ok({ variantId, quantity: allowed, maxQuantity: max, adjusted: allowed < quantity });
}
