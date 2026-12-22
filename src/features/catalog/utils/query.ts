import { PAGE_SIZE, PRICE_RANGES, type CatalogQuery, type SortOption } from "../schemas";
import type { ProductSummary } from "../types";
import { paginate, type Page } from "./pagination";
import { scoreDocument, tokenize, type SearchDocument } from "./search";

export interface CatalogEntry {
  product: ProductSummary;
  /** Searchable text for this product */
  doc: SearchDocument;
}

type Scored = { product: ProductSummary; score: number };

const byId = (a: Scored, b: Scored) => a.product.id.localeCompare(b.product.id);

const comparators: Record<SortOption, (a: Scored, b: Scored) => number> = {
  recommended: (a, b) =>
    // in-stock first, then relevance (search), bestsellers, sales
    Number(b.product.totalStock > 0) - Number(a.product.totalStock > 0) ||
    b.score - a.score ||
    Number(Boolean(b.product.isBestseller)) - Number(Boolean(a.product.isBestseller)) ||
    b.product.soldCount - a.product.soldCount ||
    byId(a, b),
  newest: (a, b) => b.product.publishedAt.localeCompare(a.product.publishedAt) || byId(a, b),
  popular: (a, b) => b.product.soldCount - a.product.soldCount || byId(a, b),
  "price-asc": (a, b) => a.product.price - b.product.price || b.product.soldCount - a.product.soldCount || byId(a, b),
  "price-desc": (a, b) => b.product.price - a.product.price || b.product.soldCount - a.product.soldCount || byId(a, b),
  rating: (a, b) =>
    b.product.rating - a.product.rating || b.product.reviewCount - a.product.reviewCount || byId(a, b),
};

/**
 * Filter → search → sort → paginate. Pure, so it is unit-tested and will be
 * replaced 1:1 by a SQL query / RPC when the catalog moves to Supabase.
 */
export function applyCatalogQuery(
  entries: readonly CatalogEntry[],
  query: CatalogQuery,
  pageSize: number = PAGE_SIZE,
): Page<ProductSummary> {
  const tokens = query.q ? tokenize(query.q) : [];
  const range = query.price ? PRICE_RANGES[query.price] : undefined;

  const matches: Scored[] = [];
  for (const { product, doc } of entries) {
    if (query.category && product.categorySlug !== query.category) continue;
    if (query.inStock && product.totalStock <= 0) continue;
    if (range && (product.price < range.min || product.price >= range.max)) continue;
    const score = scoreDocument(tokens, doc);
    if (score === 0) continue;
    matches.push({ product, score });
  }

  matches.sort(comparators[query.sort]);
  return paginate(
    matches.map((m) => m.product),
    query.page,
    pageSize,
  );
}
