import "server-only";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { productImageUrl } from "@/lib/supabase/storage";
import { ADMIN_PAGE_SIZE, pageRange, toIlikePattern } from "../table/params";
import type { ProductListParams, ProductStatus } from "./schemas";
import type { AdminProduct, AdminProductRow, CategoryOption } from "./types";

/**
 * Admin reads go through the member's session: RLS lets admins see drafts and
 * archived rows (products_select_active_or_admin). requireAdmin() is the page check.
 */
export async function listAdminProducts(params: ProductListParams): Promise<{ rows: AdminProductRow[]; total: number }> {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(params.page);

  let query = supabase
    .from("products")
    .select(
      "id, name, slug, status, updated_at, categories(name), product_variants(price, stock_quantity, is_active), product_images(storage_path, alt_text, sort_order)",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .order("sort_order", { referencedTable: "product_images", ascending: true })
    .limit(1, { referencedTable: "product_images" })
    .range(from, to);

  if (params.status) query = query.eq("status", params.status);
  if (params.category) query = query.eq("category_id", params.category);

  const pattern = toIlikePattern(params.q);
  if (pattern) {
    const { data: bySku, error: skuError } = await supabase.from("product_variants").select("product_id").ilike("sku", pattern).limit(50);
    if (skuError) throw new Error(`admin sku search: ${skuError.code} ${skuError.message}`);
    const ids = [...new Set(bySku.map((r) => r.product_id))];
    const filters = [`name.ilike.${pattern}`, `slug.ilike.${pattern}`, ...(ids.length ? [`id.in.(${ids.join(",")})`] : [])];
    query = query.or(filters.join(","));
  }

  const { data, error, count } = await query;
  // Asking for a page past the end returns 416 / PGRST103: treat it as an empty page.
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0 };
  if (error) throw new Error(`admin products: ${error.code} ${error.message}`);

  return {
    total: count ?? 0,
    rows: data.map((p) => {
      const active = p.product_variants.filter((x) => x.is_active);
      const prices = active.map((x) => x.price);
      const image = p.product_images[0];
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        status: p.status as ProductStatus,
        categoryName: p.categories?.name ?? "",
        priceMin: prices.length ? Math.min(...prices) : null,
        priceMax: prices.length ? Math.max(...prices) : null,
        totalStock: active.reduce((n, x) => n + x.stock_quantity, 0),
        variantCount: p.product_variants.length,
        cover: image ? { url: productImageUrl(image.storage_path), alt: image.alt_text } : null,
        updatedAt: p.updated_at,
      };
    }),
  };
}

export const PRODUCTS_PAGE_SIZE = ADMIN_PAGE_SIZE;

const artSchema = z.object({ kind: z.string(), tone: z.string() }).catch({ kind: "mug", tone: "sakura" });
const specsSchema = z.array(z.object({ label: z.string(), value: z.string() })).catch([]);

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data: p, error } = await supabase
    .from("products")
    .select(
      `id, name, slug, category_id, status, short_description, description, features, specs, option_name, tags,
       featured_rank, tint, art, updated_at,
       product_variants(id, name, sku, price, compare_at_price, stock_quantity, is_default, is_active, sort_order),
       product_images(id, storage_path, alt_text, sort_order, created_at)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`admin product: ${error.code} ${error.message}`);
  if (!p) return null;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    categoryId: p.category_id,
    status: p.status as ProductStatus,
    shortDescription: p.short_description ?? "",
    description: p.description ?? "",
    features: p.features,
    specs: specsSchema.parse(p.specs),
    optionName: p.option_name ?? "",
    tags: p.tags,
    featuredRank: p.featured_rank,
    tint: p.tint,
    art: artSchema.parse(p.art),
    updatedAt: p.updated_at,
    variants: [...p.product_variants]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((x) => ({
        id: x.id,
        name: x.name,
        sku: x.sku,
        price: x.price,
        compareAtPrice: x.compare_at_price,
        stock: x.stock_quantity,
        isDefault: x.is_default,
        isActive: x.is_active,
      })),
    images: [...p.product_images]
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
      .map((i) => ({ id: i.id, url: productImageUrl(i.storage_path), storagePath: i.storage_path, alt: i.alt_text, sortOrder: i.sort_order })),
  };
}

/** Every category (inactive ones too — an admin may file a product under them). */
export async function listCategoryOptions(): Promise<CategoryOption[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, name, is_active").order("sort_order");
  if (error) throw new Error(`admin categories: ${error.code} ${error.message}`);
  return data.map((c) => ({ id: c.id, name: c.name, isActive: c.is_active }));
}
