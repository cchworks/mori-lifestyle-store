import type { Category, CategoryRow, ProductRow, ProductSummary, ProductVariant } from "../types";

/**
 * Builds the list projection from a product row and its variants — the same
 * aggregates DB triggers keep in products.price_min / price_max / total_stock.
 * Throws for a product without variants: that is a data error, not a UI state.
 */
export function toProductSummary(
  row: ProductRow,
  variants: readonly ProductVariant[],
  categoryName: string,
): ProductSummary {
  if (variants.length === 0) throw new Error(`Product ${row.id} has no variants`);

  const cheapest = variants.reduce((a, b) => (b.price < a.price ? b : a));
  const onSale = cheapest.compareAtPrice != null && cheapest.compareAtPrice > cheapest.price;
  const defaultVariant = variants.find((v) => v.isDefault) ?? variants[0];

  return {
    ...row,
    categoryName,
    price: cheapest.price,
    ...(onSale ? { compareAtPrice: cheapest.compareAtPrice } : {}),
    priceMax: Math.max(...variants.map((v) => v.price)),
    totalStock: variants.reduce((n, v) => n + Math.max(0, v.stock), 0),
    variantCount: variants.length,
    defaultVariantId: defaultVariant.id,
  };
}

export function toCategory(row: CategoryRow, products: readonly Pick<ProductRow, "categorySlug">[]): Category {
  return { ...row, productCount: products.filter((p) => p.categorySlug === row.slug).length };
}
