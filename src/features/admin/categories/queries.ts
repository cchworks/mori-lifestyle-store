import "server-only";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_ICONS } from "./schemas";
import { MEDIA_TINTS } from "../products/schemas";
import { pageRange, toIlikePattern } from "../table/params";
import type { CategoryListParams } from "./schemas";
import type { AdminCategory } from "./types";

const pick = <T extends string>(list: readonly T[], value: string, fallback: T): T =>
  (list as readonly string[]).includes(value) ? (value as T) : fallback;

/** Admins see inactive categories too (categories_select_active_or_admin). Ordered as in the shop. */
export async function listAdminCategories(params: CategoryListParams): Promise<{ rows: AdminCategory[]; total: number }> {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(params.page);

  let query = supabase
    .from("categories")
    .select("id, slug, name, name_jp, description, icon_key, tint, is_active, sort_order, updated_at, products(count)", { count: "exact" })
    .order("sort_order")
    .order("name")
    .range(from, to);
  if (params.status) query = query.eq("is_active", params.status === "active");
  const pattern = toIlikePattern(params.q);
  if (pattern) query = query.or(`name.ilike.${pattern},slug.ilike.${pattern},name_jp.ilike.${pattern}`);

  const { data, error, count } = await query;
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0 };
  if (error) throw new Error(`admin categories: ${error.code} ${error.message}`);

  return {
    total: count ?? 0,
    rows: data.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      nameJp: c.name_jp,
      description: c.description ?? "",
      icon: pick(CATEGORY_ICONS, c.icon_key, "home"),
      tint: pick(MEDIA_TINTS, c.tint, "mochi"),
      isActive: c.is_active,
      sortOrder: c.sort_order,
      productCount: c.products[0]?.count ?? 0,
      updatedAt: c.updated_at,
    })),
  };
}
