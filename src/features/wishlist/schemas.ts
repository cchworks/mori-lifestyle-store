import { z } from "zod";

/** Per-member cap, also enforced by the limit_wishlist_items trigger. */
export const MAX_WISHLIST_ITEMS = 100;

/** Explicit target state (not a blind toggle), so retries and double clicks are idempotent. */
export const setWishlistItemSchema = z.object({
  productId: z.uuid(),
  saved: z.boolean(),
});
export type SetWishlistItemInput = z.input<typeof setWishlistItemSchema>;

/** Products picked before signing in, saved right after login. */
export const pendingWishlistSchema = z.array(z.uuid()).max(MAX_WISHLIST_ITEMS);
