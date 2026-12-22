import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { loadCatalog } from "./source";
import type { CatalogSnapshot } from "./source-types";
import type { CatalogQuery } from "./schemas";
import type { Category, CategoryRow, ProductDetail, ProductRow, ProductSummary, ProductVariant } from "./types";
import { toCategory, toProductSummary } from "./utils/derive";
import type { Page } from "./utils/pagination";
import { applyCatalogQuery, type CatalogEntry } from "./utils/query";

/**
 * Catalog read model. Server Components only (enforced by `server-only`).
 *
 * Data comes from Supabase through `source.ts` (anon role, RLS: active rows
 * only). Every query is an async, cached function tagged `catalog`
 * (call `revalidateTag("catalog")` after admin edits).
 * Stock shown here may be up to the cache lifetime old; cart and checkout
 * re-check it on the server without cache.
 */
export const CATALOG_TAG = "catalog";

function cached() {
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
}

// ---------------------------------------------------------------- internals

interface CatalogIndex {
  categories: CategoryRow[];
  products: ProductRow[];
  categoryBySlug: Map<string, CategoryRow>;
  variantsOf: (productId: string) => ProductVariant[];
  summaries: ProductSummary[];
  featured: { spotlight: string | null; picks: string[] };
}

/** One cached read of the whole catalog (it is small); every query derives from it. */
async function snapshot(): Promise<CatalogSnapshot> {
  "use cache";
  cached();
  return loadCatalog();
}

async function catalog(): Promise<CatalogIndex> {
  const snap = await snapshot();
  const categoryBySlug = new Map<string, CategoryRow>(snap.categories.map((c) => [c.slug, c]));
  const byProduct = new Map<string, ProductVariant[]>();
  for (const v of snap.variants) byProduct.set(v.productId, [...(byProduct.get(v.productId) ?? []), v]);
  const variantsOf = (id: string) => byProduct.get(id) ?? [];
  const products = snap.products.filter((p) => variantsOf(p.id).length > 0 && categoryBySlug.has(p.categorySlug));
  return {
    categories: snap.categories,
    products,
    categoryBySlug,
    variantsOf,
    summaries: products.map((row) => toProductSummary(row, variantsOf(row.id), categoryBySlug.get(row.categorySlug)?.name ?? "")),
    featured: snap.featured,
  };
}

function entries(c: CatalogIndex): CatalogEntry[] {
  return c.summaries.map((product) => ({
    product,
    doc: {
      title: product.name,
      body: [
        product.categoryName,
        product.blurb ?? "",
        product.description ?? "",
        ...(product.features ?? []),
        ...(product.specs ?? []).map((s) => s.value),
        ...c.variantsOf(product.id).map((v) => v.name),
      ],
    },
  }));
}

// ---------------------------------------------------------------- queries

export async function listCategories(): Promise<Category[]> {
  "use cache";
  cached();
  const c = await catalog();
  return c.categories.map((row) => toCategory(row, c.products));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  "use cache";
  cached();
  const c = await catalog();
  const row = c.categoryBySlug.get(slug);
  return row ? toCategory(row, c.products) : null;
}

/** Filtered, searched, sorted and paginated product list. Unknown categories are ignored. */
export async function listProducts(query: CatalogQuery): Promise<Page<ProductSummary>> {
  "use cache";
  cached();
  const c = await catalog();
  const safeQuery = query.category && !c.categoryBySlug.has(query.category) ? { ...query, category: undefined } : query;
  return applyCatalogQuery(entries(c), safeQuery);
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cached();
  const c = await catalog();
  const row = c.products.find((p) => p.slug === slug);
  const category = row && c.categoryBySlug.get(row.categorySlug);
  if (!row || !category) return null;
  const variants = c.variantsOf(row.id);
  return { ...toProductSummary(row, variants, category.name), category, variants };
}

/** Same category first, then best sellers, excluding the product itself. */
export async function getRelatedProducts(productId: string, limit = 4): Promise<ProductSummary[]> {
  "use cache";
  cached();
  const all = (await catalog()).summaries;
  const self = all.find((p) => p.id === productId);
  if (!self) return [];
  const others = all.filter((p) => p.id !== productId && p.totalStock > 0);
  const sameCategory = others.filter((p) => p.categorySlug === self.categorySlug);
  const fill = others
    .filter((p) => p.categorySlug !== self.categorySlug)
    .sort((a, b) => b.soldCount - a.soldCount);
  return [...sameCategory, ...fill].slice(0, limit);
}

/** Home merchandising from products.featured_rank (1 = spotlight, then picks). */
export async function getFeaturedProducts(): Promise<{ spotlight: ProductSummary | null; picks: ProductSummary[] }> {
  "use cache";
  cached();
  const c = await catalog();
  const bySlug = new Map(c.summaries.map((p) => [p.slug, p]));
  return {
    spotlight: (c.featured.spotlight && bySlug.get(c.featured.spotlight)) || null,
    picks: c.featured.picks.flatMap((s) => bySlug.get(s) ?? []),
  };
}

export async function getNewArrivals(limit = 8): Promise<ProductSummary[]> {
  "use cache";
  cached();
  return (await catalog()).summaries
    .filter((p) => p.isNew)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);
}

/** Every product, for the design-system page and static params. */
export async function listAllProducts(): Promise<ProductSummary[]> {
  "use cache";
  cached();
  return (await catalog()).summaries;
}

export async function listProductSlugs(): Promise<string[]> {
  "use cache";
  cached();
  return (await catalog()).products.map((p) => p.slug);
}
