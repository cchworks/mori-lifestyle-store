import type { PurchasableVariant } from "@/features/catalog/inventory";
import { DEFAULT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD } from "@/lib/money";
import { MAX_QTY_PER_ITEM } from "../schemas";
import type { CartItem, CartQuote, QuotedCartLine } from "../types";

/** Duplicate variant ids are merged (quantities summed), keeping first-seen order. */
export function mergeCartItems(items: readonly CartItem[]): CartItem[] {
  const merged = new Map<string, number>();
  for (const { variantId, quantity } of items) merged.set(variantId, (merged.get(variantId) ?? 0) + quantity);
  return [...merged].map(([variantId, quantity]) => ({ variantId, quantity }));
}

export function maxPurchasable(stock: number): number {
  return Math.max(0, Math.min(MAX_QTY_PER_ITEM, stock));
}

export function shippingFeeFor(subtotal: number): number {
  if (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return DEFAULT_SHIPPING_FEE;
}

/**
 * Prices a cart from live variant data. Pure — the only place where line
 * totals, subtotal, shipping and total are computed, and it runs on the server.
 * (Phase 4 moves the authoritative version into the `place_order` DB function.)
 */
export function quoteCart(items: readonly CartItem[], variants: ReadonlyMap<string, PurchasableVariant>): CartQuote {
  const lines: QuotedCartLine[] = mergeCartItems(items).map(({ variantId, quantity: requested }) => {
    const v = variants.get(variantId);
    if (!v) {
      return { variantId, status: "unavailable", requestedQuantity: requested, quantity: 0, maxQuantity: 0, unitPrice: 0, lineTotal: 0, product: null };
    }

    const max = maxPurchasable(v.stock);
    const quantity = Math.min(requested, max);
    const status = max === 0 ? "out_of_stock" : quantity < requested ? "adjusted" : "ok";

    return {
      variantId,
      status,
      requestedQuantity: requested,
      quantity,
      maxQuantity: max,
      unitPrice: v.price,
      ...(v.compareAtPrice != null ? { compareAtPrice: v.compareAtPrice } : {}),
      lineTotal: v.price * quantity,
      product: {
        id: v.productId,
        slug: v.slug,
        name: v.productName,
        ...(v.variantName ? { variantName: v.variantName } : {}),
        tint: v.tint,
        art: v.art,
        ...(v.cover ? { images: [v.cover] } : {}),
      },
    };
  });

  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  const shippingFee = shippingFeeFor(subtotal);
  const purchasable = lines.filter((l) => l.quantity > 0);

  return {
    lines,
    itemCount: purchasable.reduce((n, l) => n + l.quantity, 0),
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    canCheckout: purchasable.length > 0 && lines.every((l) => l.status === "ok" || l.status === "adjusted"),
  };
}
