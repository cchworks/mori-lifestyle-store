import "server-only";

import { getPurchasableVariants } from "@/features/catalog/inventory";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { t } from "@/lib/i18n";
import { cartQuoteRequestSchema } from "../schemas";
import type { CartQuote } from "../types";
import { mergeCartItems, quoteCart } from "../utils/quote";

/** Validates the request and prices it against live (uncached) inventory. */
export async function getCartQuote(body: unknown): Promise<ActionResult<CartQuote, "INVALID_INPUT">> {
  const parsed = cartQuoteRequestSchema.safeParse(body);
  if (!parsed.success) return fail("INVALID_INPUT", t.cart.errors.invalid);

  const items = mergeCartItems(parsed.data.items);
  const variants = await getPurchasableVariants(items.map((i) => i.variantId));
  return ok(quoteCart(items, variants));
}
