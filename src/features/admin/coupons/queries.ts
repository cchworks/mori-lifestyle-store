import "server-only";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pageRange, toIlikePattern } from "../table/params";
import type { CouponListParams } from "./schemas";
import type { AdminCoupon } from "./types";

/** Newest first. Admin-only read (RLS `coupons_select_admin`). */
export async function listAdminCoupons(params: CouponListParams): Promise<{ rows: AdminCoupon[]; total: number; now: number }> {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(params.page);
  const nowIso = new Date().toISOString();

  let query = supabase
    .from("coupons")
    .select(
      "id, code, description, discount_type, discount_value, max_discount_amount, min_subtotal, usage_limit, usage_count, per_user_limit, starts_at, ends_at, is_active, orders(count)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);

  if (params.status === "inactive") query = query.eq("is_active", false);
  if (params.status === "active") query = query.eq("is_active", true).or(`starts_at.is.null,starts_at.lte.${nowIso}`).or(`ends_at.is.null,ends_at.gte.${nowIso}`);
  if (params.status === "scheduled") query = query.eq("is_active", true).gt("starts_at", nowIso);
  if (params.status === "ended") query = query.eq("is_active", true).lt("ends_at", nowIso);

  const pattern = toIlikePattern(params.q);
  if (pattern) query = query.or(`code.ilike.${pattern},description.ilike.${pattern}`);

  const { data, error, count } = await query;
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0, now: Date.parse(nowIso) };
  if (error) throw new Error(`admin coupons: ${error.code} ${error.message}`);

  return {
    total: count ?? 0,
    now: Date.parse(nowIso),
    rows: data.map((c) => ({
      id: c.id,
      code: c.code,
      description: c.description ?? "",
      discountType: c.discount_type,
      discountValue: c.discount_value,
      maxDiscount: c.max_discount_amount,
      minSubtotal: c.min_subtotal,
      usageLimit: c.usage_limit,
      usageCount: c.usage_count,
      perUserLimit: c.per_user_limit,
      startsAt: c.starts_at,
      endsAt: c.ends_at,
      isActive: c.is_active,
      orderCount: c.orders[0]?.count ?? 0,
    })),
  };
}
