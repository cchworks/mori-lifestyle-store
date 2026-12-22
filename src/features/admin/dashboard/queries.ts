import "server-only";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const orderStatus = z.enum(["pending_payment", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"]);

/** Shape of admin_dashboard's jsonb (see the admin migration). */
export const dashboardSchema = z.object({
  today: z.object({ revenue: z.number(), orders: z.number() }),
  month: z.object({ revenue: z.number(), orders: z.number(), average: z.number() }),
  to_ship: z.number(),
  pending_payment: z.number(),
  customers: z.object({ total: z.number(), new_this_month: z.number() }),
  products: z.object({ active: z.number(), draft: z.number(), archived: z.number() }),
  series: z.array(z.object({ date: z.string(), revenue: z.number(), orders: z.number() })),
  status_counts: z.record(z.string(), z.number()),
  low_stock: z.array(
    z.object({
      variant_id: z.string(),
      product_id: z.string(),
      product_name: z.string(),
      variant_name: z.string(),
      sku: z.string(),
      stock: z.number(),
      variant_count: z.number(),
    }),
  ),
  recent_orders: z.array(
    z.object({ id: z.string(), order_number: z.string(), status: orderStatus, total: z.number(), created_at: z.string(), customer_name: z.string().nullable() }),
  ),
  top_products: z.array(z.object({ product_id: z.string(), product_name: z.string(), quantity: z.number(), revenue: z.number() })),
  days: z.number(),
});
export type DashboardData = z.infer<typeof dashboardSchema>;

export const DASHBOARD_RANGES = [7, 30, 90] as const;
export const dashboardDaysSchema = z.coerce
  .number()
  .int()
  .refine((n) => (DASHBOARD_RANGES as readonly number[]).includes(n))
  .catch(30);

/** KPIs from Postgres (admin_dashboard re-checks is_admin()). Throws on failure → error boundary. */
export async function getDashboard(days: number): Promise<DashboardData> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard", { p_days: days });
  if (error) throw new Error(`admin_dashboard: ${error.code} ${error.message}`);
  return dashboardSchema.parse(data);
}
