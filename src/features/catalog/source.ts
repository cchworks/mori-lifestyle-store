import "server-only";

import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";
import { productImageUrl } from "@/lib/supabase/storage";
import type { CatalogSnapshot, LiveVariant } from "./source-types";
import type { CategoryRow, MediaTint, ProductImage, ProductRow, ProductSpec, ProductVariant } from "./types";

/**
 * The catalog's only connection to the database (Supabase, anon role, RLS:
 * active rows only). `queries.ts` caches what it builds from `loadCatalog()`;
 * `loadLiveVariants()` is deliberately uncached for cart / checkout decisions.
 * Tests replace this module with `source.mock.ts` (see src/test/setup.ts).
 */

const artSchema = z.object({
  kind: z.string(),
  tone: z.string(),
  accent: z.string().optional(),
  face: z.boolean().optional(),
});
const specsSchema = z.array(z.object({ label: z.string(), value: z.string() }));

type CategoryDb = { id: string; slug: string; name: string; name_jp: string; icon_key: string; tint: string };
type ProductDb = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  tags: string[];
  option_name: string | null;
  tint: string;
  art: unknown;
  features: string[];
  specs: unknown;
  featured_rank: number | null;
  avg_rating: number;
  review_count: number;
  sold_count: number;
  published_at: string | null;
};
type VariantDb = {
  id: string;
  product_id: string;
  sku: string;
  name: string;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  is_default: boolean;
  sort_order: number;
};

type ImageDb = { id: string; product_id: string; storage_path: string; alt_text: string; width: number | null; height: number | null };
const IMAGE_COLUMNS = "id, product_id, storage_path, alt_text, width, height";

function groupImages(rows: ImageDb[]): Map<string, ProductImage[]> {
  const byProduct = new Map<string, ProductImage[]>();
  for (const r of rows) {
    const image = { id: r.id, url: productImageUrl(r.storage_path), alt: r.alt_text, width: r.width, height: r.height };
    byProduct.set(r.product_id, [...(byProduct.get(r.product_id) ?? []), image]);
  }
  return byProduct;
}

const PRODUCT_COLUMNS =
  "id, category_id, slug, name, short_description, description, tags, option_name, tint, art, features, specs, featured_rank, avg_rating, review_count, sold_count, published_at";
const VARIANT_COLUMNS = "id, product_id, sku, name, price, compare_at_price, stock_quantity, is_default, sort_order";

function fail(what: string, error: { message: string; code?: string }): never {
  // Surfaced to the route's error boundary — never replaced with fake data.
  throw new Error(`catalog ${what}: ${error.code ?? ""} ${error.message}`);
}

function toCategoryRow(c: CategoryDb): CategoryRow {
  // icon_key / tint are written by our own seed and admin tools; the UI falls back gracefully on unknown keys.
  return { slug: c.slug, name: c.name, jp: c.name_jp, icon: c.icon_key as CategoryRow["icon"], tint: c.tint as MediaTint };
}

function toProductRow(p: ProductDb, categorySlug: string, images: ProductImage[] = []): ProductRow {
  const art = artSchema.parse(p.art) as ProductRow["art"];
  const specs: ProductSpec[] = specsSchema.parse(p.specs);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    categorySlug,
    rating: Number(p.avg_rating),
    reviewCount: p.review_count,
    soldCount: p.sold_count,
    publishedAt: p.published_at ?? new Date(0).toISOString(),
    ...(p.tags.includes("new") ? { isNew: true } : {}),
    ...(p.tags.includes("bestseller") ? { isBestseller: true } : {}),
    tint: p.tint as MediaTint,
    art,
    ...(p.option_name ? { optionName: p.option_name } : {}),
    ...(p.short_description ? { blurb: p.short_description } : {}),
    ...(p.description ? { description: p.description } : {}),
    ...(p.features.length ? { features: p.features } : {}),
    ...(specs.length ? { specs } : {}),
    ...(images.length ? { images } : {}),
  };
}

function toVariant(v: VariantDb): ProductVariant {
  return {
    id: v.id,
    productId: v.product_id,
    sku: v.sku,
    name: v.name,
    price: v.price,
    ...(v.compare_at_price != null && v.compare_at_price > v.price ? { compareAtPrice: v.compare_at_price } : {}),
    stock: Math.max(0, v.stock_quantity),
    isDefault: v.is_default,
  };
}

export async function loadCatalog(): Promise<CatalogSnapshot> {
  const supabase = createPublicClient();
  const [cats, prods, vars, imgs] = await Promise.all([
    supabase.from("categories").select("id, slug, name, name_jp, icon_key, tint").order("sort_order"),
    supabase.from("products").select(PRODUCT_COLUMNS).order("published_at", { ascending: true }),
    supabase.from("product_variants").select(VARIANT_COLUMNS).order("product_id").order("sort_order"),
    supabase.from("product_images").select(IMAGE_COLUMNS).order("sort_order").order("created_at"),
  ]);
  if (cats.error) fail("categories", cats.error);
  if (imgs.error) fail("images", imgs.error);
  const imagesOf = groupImages(imgs.data);
  if (prods.error) fail("products", prods.error);
  if (vars.error) fail("variants", vars.error);

  const slugById = new Map(cats.data.map((c) => [c.id, c.slug]));
  // RLS already hides inactive categories' products; this also drops products whose variants are all hidden.
  const variants = vars.data.map(toVariant);
  const withVariants = new Set(variants.map((v) => v.productId));
  const productRows = prods.data.filter((p) => slugById.has(p.category_id) && withVariants.has(p.id));

  const ranked = productRows.filter((p) => p.featured_rank != null).sort((a, b) => (a.featured_rank ?? 0) - (b.featured_rank ?? 0));

  return {
    categories: cats.data.map(toCategoryRow),
    products: productRows.map((p) => toProductRow(p, slugById.get(p.category_id) ?? "", imagesOf.get(p.id))),
    variants,
    featured: { spotlight: ranked[0]?.slug ?? null, picks: ranked.slice(1).map((p) => p.slug) },
  };
}

/** Slugs for Proxy's 404 decision (no React cache available there). */
export async function loadSlugs(): Promise<{ products: string[]; categories: string[] }> {
  const supabase = createPublicClient();
  const [cats, prods] = await Promise.all([supabase.from("categories").select("slug"), supabase.from("products").select("slug")]);
  if (cats.error) fail("category slugs", cats.error);
  if (prods.error) fail("product slugs", prods.error);
  return { categories: cats.data.map((c) => c.slug), products: prods.data.map((p) => p.slug) };
}

/** Live price + stock for the given variant ids, with their product. Never cached. */
export async function loadLiveVariants(ids: readonly string[]): Promise<LiveVariant[]> {
  const uuids = ids.filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));
  if (uuids.length === 0) return [];
  const supabase = createPublicClient();
  const vars = await supabase.from("product_variants").select(VARIANT_COLUMNS).in("id", uuids);
  if (vars.error) fail("live variants", vars.error);
  if (vars.data.length === 0) return [];

  const productIds = [...new Set(vars.data.map((v) => v.product_id))];
  const [prods, siblings, imgs] = await Promise.all([
    supabase.from("products").select(`${PRODUCT_COLUMNS}, categories!inner(slug)`).in("id", productIds),
    supabase.from("product_variants").select("product_id").in("product_id", productIds),
    supabase.from("product_images").select(IMAGE_COLUMNS).in("product_id", productIds).order("sort_order").order("created_at"),
  ]);
  if (prods.error) fail("live products", prods.error);
  if (imgs.error) fail("live images", imgs.error);
  const imagesOf = groupImages(imgs.data);
  if (siblings.error) fail("live siblings", siblings.error);

  const productById = new Map(prods.data.map((p) => [p.id, p]));
  const siblingCount = new Map<string, number>();
  for (const s of siblings.data) siblingCount.set(s.product_id, (siblingCount.get(s.product_id) ?? 0) + 1);

  return vars.data.flatMap((v) => {
    const p = productById.get(v.product_id);
    if (!p) return [];
    return [{ variant: toVariant(v), product: toProductRow(p, p.categories.slug, imagesOf.get(p.id)?.slice(0, 1)), siblingCount: siblingCount.get(p.id) ?? 1 }];
  });
}
