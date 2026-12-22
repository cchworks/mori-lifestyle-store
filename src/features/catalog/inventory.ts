import "server-only";

import { loadLiveVariants } from "./source";
import type { ProductRow } from "./types";

/**
 * Live price + stock for the cart (add / update / quote). Unlike `queries.ts`
 * this is **never cached**: money and stock decisions always read current data.
 * The authoritative check at purchase time is the `place_order` DB function,
 * which locks the variant rows and decrements stock in one transaction.
 */
export interface PurchasableVariant {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  /** Only set when the product has more than one variant */
  variantName?: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  tint: ProductRow["tint"];
  art: ProductRow["art"];
  /** Cover photo, when the product has one */
  cover?: { url: string; alt: string };
}

export async function getPurchasableVariants(variantIds: readonly string[]): Promise<Map<string, PurchasableVariant>> {
  const result = new Map<string, PurchasableVariant>();
  if (variantIds.length === 0) return result;

  for (const { variant: v, product, siblingCount } of await loadLiveVariants([...new Set(variantIds)])) {
    result.set(v.id, {
      variantId: v.id,
      productId: product.id,
      slug: product.slug,
      productName: product.name,
      ...(siblingCount > 1 ? { variantName: v.name } : {}),
      price: v.price,
      ...(v.compareAtPrice != null ? { compareAtPrice: v.compareAtPrice } : {}),
      stock: v.stock,
      tint: product.tint,
      art: product.art,
      ...(product.images?.[0] ? { cover: { url: product.images[0].url, alt: product.images[0].alt } } : {}),
    });
  }
  return result;
}
