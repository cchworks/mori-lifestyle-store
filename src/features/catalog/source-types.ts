import type { CategoryRow, ProductRow, ProductVariant } from "./types";

/** Everything the storefront reads, as returned by the catalog source. */
export interface CatalogSnapshot {
  categories: CategoryRow[];
  products: ProductRow[];
  variants: ProductVariant[];
  /** Home page merchandising (products.featured_rank) */
  featured: { spotlight: string | null; picks: string[] };
}

export interface LiveVariant {
  variant: ProductVariant;
  product: ProductRow;
  /** Number of variants of the product (variant names are shown only when > 1) */
  siblingCount: number;
}
