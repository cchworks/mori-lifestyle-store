import { categories, featuredSlugs, productVariants, products } from "./mock-data";
import type { CatalogSnapshot, LiveVariant } from "./source-types";

/**
 * In-memory catalog source for tests (wired in src/test/setup.ts). Same
 * contract as `source.ts`, backed by mock-data.ts — the file the DB seed is
 * generated from — so tests and the seeded database describe the same catalog.
 */
export async function loadCatalog(): Promise<CatalogSnapshot> {
  return {
    categories: structuredClone(categories),
    products: structuredClone(products),
    variants: structuredClone(productVariants),
    featured: { spotlight: featuredSlugs.spotlight, picks: [...featuredSlugs.picks] },
  };
}

export async function loadSlugs(): Promise<{ products: string[]; categories: string[] }> {
  return { products: products.map((p) => p.slug), categories: categories.map((c) => c.slug) };
}

export async function loadLiveVariants(ids: readonly string[]): Promise<LiveVariant[]> {
  const wanted = new Set(ids);
  return productVariants.flatMap((v) => {
    const product = products.find((p) => p.id === v.productId);
    if (!wanted.has(v.id) || !product) return [];
    return [{ variant: { ...v }, product: structuredClone(product), siblingCount: productVariants.filter((x) => x.productId === v.productId).length }];
  });
}
