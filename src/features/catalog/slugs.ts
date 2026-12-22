import { loadSlugs } from "./source";

/**
 * Existence checks for Proxy (see src/proxy.ts). With Cache Components a page
 * streams its shell before `notFound()` can run, so a real 404 status has to
 * be decided before rendering. Proxy cannot use `use cache`, so the slug list
 * is kept in memory for a short time per server instance.
 *
 * If the database cannot be reached the check **fails open** (treats the slug
 * as known): the page then renders its own error / not-found state instead of
 * every catalog URL turning into a 404.
 */
const TTL_MS = 60_000;
/** A miss reloads the list (new products from the admin), at most this often. */
const MISS_RELOAD_MS = 5_000;

interface SlugSets {
  at: number;
  products: Set<string>;
  categories: Set<string>;
}

let cache: SlugSets | null = null;
let inflight: Promise<SlugSets | null> | null = null;

async function slugSets(force = false): Promise<SlugSets | null> {
  if (cache && Date.now() - cache.at < (force ? MISS_RELOAD_MS : TTL_MS)) return cache;
  inflight ??= loadSlugs()
    .then((s): SlugSets => (cache = { at: Date.now(), products: new Set(s.products), categories: new Set(s.categories) }))
    .catch((error: unknown) => {
      console.error("[catalog] slug lookup failed", error);
      return cache; // keep serving the last known list, or null → fail open
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

async function isKnown(kind: "products" | "categories", slug: string): Promise<boolean> {
  const sets = await slugSets();
  if (!sets) return true;
  if (sets[kind].has(slug)) return true;
  const fresh = await slugSets(true);
  return fresh ? fresh[kind].has(slug) : true;
}

export const isKnownProductSlug = (slug: string) => isKnown("products", slug);
export const isKnownCategorySlug = (slug: string) => isKnown("categories", slug);

/** Test helper: forget the cached slug list. */
export function resetSlugCache() {
  cache = null;
  inflight = null;
}
