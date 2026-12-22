import { z } from "zod";

export const SORT_OPTIONS = ["recommended", "newest", "popular", "price-asc", "price-desc", "rating"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

/** Price buckets in TWD (inclusive min, exclusive max). */
export const PRICE_RANGES = {
  "under-300": { min: 0, max: 300 },
  "300-600": { min: 300, max: 600 },
  "600-1000": { min: 600, max: 1000 },
  "1000-up": { min: 1000, max: Number.POSITIVE_INFINITY },
} as const;
export type PriceRange = keyof typeof PRICE_RANGES;
export const PRICE_RANGE_KEYS = Object.keys(PRICE_RANGES) as PriceRange[];

export const PAGE_SIZE = 12;
export const MAX_QUERY_LENGTH = 50;

export const slugSchema = z.string().regex(/^[a-z0-9-]{1,80}$/);

/** `?a=1&a=2` arrives as an array — only the first value counts. */
const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const optionalText = z.preprocess(first, z.string().trim().max(200).optional());

/**
 * URL search params of every product list (/products, /categories/[slug], /search).
 * Never throws: any invalid value silently falls back to its default
 * (e.g. `?page=-1&sort=hack` → page 1, recommended).
 */
export const catalogSearchParamsSchema = z.object({
  q: optionalText
    .transform((v) => (v ? v.slice(0, MAX_QUERY_LENGTH) : undefined))
    .catch(undefined),
  category: z.preprocess(first, slugSchema.optional()).catch(undefined),
  sort: z.preprocess(first, z.enum(SORT_OPTIONS).default("recommended")).catch("recommended"),
  price: z.preprocess(first, z.enum(PRICE_RANGE_KEYS as [PriceRange, ...PriceRange[]]).optional()).catch(undefined),
  inStock: z
    .preprocess(first, z.literal("1").optional())
    .transform((v) => v === "1")
    .catch(false),
  page: z.preprocess(first, z.coerce.number().int().min(1).max(999).default(1)).catch(1),
});

export type CatalogQuery = z.output<typeof catalogSearchParamsSchema>;

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseCatalogSearchParams(raw: RawSearchParams): CatalogQuery {
  return catalogSearchParamsSchema.parse(raw);
}

export const DEFAULT_CATALOG_QUERY: CatalogQuery = parseCatalogSearchParams({});
