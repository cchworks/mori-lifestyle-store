import { z } from "zod";

/** Per-line cap (Roadmap Phase 5: quantity ≤ min(stock, 10)). */
export const MAX_QTY_PER_ITEM = 10;
/** Distinct lines a cart may hold — bounds the work of one quote request. */
export const MAX_CART_LINES = 30;

export const variantIdSchema = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);

/**
 * Shared by the client (before calling) and the server (always re-parsed).
 * Note: never a price — the server looks prices up itself.
 */
export const addToCartSchema = z.object({
  variantId: variantIdSchema,
  quantity: z.number().int().min(1).max(MAX_QTY_PER_ITEM),
  /** Quantity already in the guest cart (client state, so only used as an upper bound) */
  currentQuantity: z.number().int().min(0).max(999).default(0),
});
export type AddToCartInput = z.input<typeof addToCartSchema>;

export const updateCartItemSchema = z.object({
  variantId: variantIdSchema,
  quantity: z.number().int().min(1).max(999),
});
export type UpdateCartItemInput = z.input<typeof updateCartItemSchema>;

/** Body of POST /api/cart/quote. Oversized quantities are accepted and clamped, not rejected. */
export const cartQuoteRequestSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: variantIdSchema,
        quantity: z.number().int().min(1).max(999),
      }),
    )
    .max(MAX_CART_LINES),
});
export type CartQuoteRequest = z.input<typeof cartQuoteRequestSchema>;
