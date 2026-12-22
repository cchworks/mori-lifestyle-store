import "server-only";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ProductStatus } from "../products/schemas";
import { pageRange, toIlikePattern } from "../table/params";
import { LOW_STOCK, type HistoryParams, type InventoryListParams, type InventoryReason } from "./schemas";
import type { AdjustmentRow, InventoryRow } from "./types";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Variant ids whose SKU or product name matches (two queries: PostgREST cannot OR across tables). */
async function matchingVariantIds(supabase: Client, pattern: string, withProductName: boolean): Promise<string[]> {
  const bySku = supabase.from("product_variants").select("id").ilike("sku", pattern).limit(200);
  const byName = withProductName ? supabase.from("products").select("product_variants(id)").ilike("name", pattern).limit(100) : null;
  const [skus, names] = await Promise.all([bySku, byName]);
  if (skus.error) throw new Error(`admin sku search: ${skus.error.code} ${skus.error.message}`);
  if (names?.error) throw new Error(`admin name search: ${names.error.code} ${names.error.message}`);
  const ids = new Set(skus.data.map((r) => r.id));
  for (const p of names?.data ?? []) for (const v of p.product_variants) ids.add(v.id);
  return [...ids];
}

/** Every variant with its stock; lowest stock first. Admins see drafts too (RLS). */
export async function listInventory(params: InventoryListParams): Promise<{ rows: InventoryRow[]; total: number }> {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(params.page);

  let query = supabase
    .from("product_variants")
    .select("id, sku, name, stock_quantity, is_active, product_id, products!inner(name, status, product_variants(count))", { count: "exact" })
    .order("stock_quantity")
    .order("sku")
    .range(from, to);
  if (params.level === "low") query = query.lte("stock_quantity", LOW_STOCK);
  if (params.level === "out") query = query.eq("stock_quantity", 0);
  if (params.status) query = query.eq("products.status", params.status);

  const pattern = toIlikePattern(params.q);
  if (pattern) {
    const ids = await matchingVariantIds(supabase, pattern, true);
    if (ids.length === 0) return { rows: [], total: 0 };
    query = query.in("id", ids);
  }

  const { data, error, count } = await query;
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0 };
  if (error) throw new Error(`admin inventory: ${error.code} ${error.message}`);

  return {
    total: count ?? 0,
    rows: data.map((v) => ({
      variantId: v.id,
      productId: v.product_id,
      productName: v.products.name,
      productStatus: v.products.status as ProductStatus,
      variantName: v.name,
      sku: v.sku,
      stock: v.stock_quantity,
      isActive: v.is_active,
      variantCount: v.products.product_variants[0]?.count ?? 1,
    })),
  };
}

/** Stock history, newest first, with who made each manual change. */
export async function listAdjustments(params: HistoryParams): Promise<{ rows: AdjustmentRow[]; total: number; variantSku: string | null }> {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(params.page);

  let query = supabase
    .from("inventory_adjustments")
    .select("id, created_at, delta, reason, note, created_by, variant_id, orders(order_number), product_variants(sku, name, products(name))", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);
  if (params.reason) query = query.eq("reason", params.reason);
  if (params.variant) query = query.eq("variant_id", params.variant);

  const pattern = toIlikePattern(params.q);
  if (pattern) {
    const ids = await matchingVariantIds(supabase, pattern, false);
    if (ids.length === 0) return { rows: [], total: 0, variantSku: null };
    query = query.in("variant_id", ids);
  }

  const [{ data, error, count }, variant] = await Promise.all([
    query,
    params.variant ? supabase.from("product_variants").select("sku").eq("id", params.variant).maybeSingle() : null,
  ]);
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0, variantSku: variant?.data?.sku ?? null };
  if (error) throw new Error(`admin inventory history: ${error.code} ${error.message}`);

  // created_by has no foreign key (it may be a deleted user): look the names up separately.
  const userIds = [...new Set(data.map((r) => r.created_by).filter((id): id is string => id !== null))];
  const names = new Map<string, string>();
  if (userIds.length) {
    const { data: people, error: peopleError } = await supabase.from("profiles").select("id, display_name").in("id", userIds);
    if (peopleError) throw new Error(`admin inventory people: ${peopleError.code} ${peopleError.message}`);
    for (const p of people) names.set(p.id, p.display_name ?? "");
  }

  return {
    total: count ?? 0,
    variantSku: variant?.data?.sku ?? null,
    rows: data.map((r) => ({
      id: r.id,
      createdAt: r.created_at,
      variantId: r.variant_id,
      sku: r.product_variants?.sku ?? "",
      productName: r.product_variants?.products?.name ?? "",
      variantName: r.product_variants?.name ?? "",
      reason: r.reason as InventoryReason,
      delta: r.delta,
      note: r.note ?? "",
      orderNumber: r.orders?.order_number ?? null,
      by: r.created_by ? (names.get(r.created_by) ?? null) : null,
    })),
  };
}
