import "server-only";

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_PAGE_SIZE } from "../table/params";
import { userIdSchema, type UserListParams } from "./schemas";
import type { AdminMember, MemberOrder } from "./types";

interface MemberRow {
  id: string;
  email: string | null;
  display_name: string;
  phone: string | null;
  role: AdminMember["role"];
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  order_count: number;
  total_spent: number;
}

const toMember = (r: MemberRow): AdminMember => ({
  id: r.id,
  email: r.email,
  displayName: r.display_name,
  phone: r.phone,
  role: r.role,
  createdAt: r.created_at,
  lastSignInAt: r.last_sign_in_at,
  emailConfirmed: r.email_confirmed,
  orderCount: r.order_count,
  totalSpent: Number(r.total_spent),
});

/**
 * Emails live in auth.users, which the Data API cannot read: admin_list_users
 * (security definer, admin-only) joins them in. Newest members first.
 */
export async function listAdminMembers(params: UserListParams): Promise<{ rows: AdminMember[]; total: number; selfId: string }> {
  const self = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users", {
    ...(params.q ? { p_query: params.q } : {}),
    ...(params.role ? { p_role: params.role } : {}),
    p_limit: ADMIN_PAGE_SIZE,
    p_offset: (params.page - 1) * ADMIN_PAGE_SIZE,
  });
  if (error) throw new Error(`admin users: ${error.code} ${error.message}`);
  return { rows: data.map(toMember), total: Number(data[0]?.total_count ?? 0), selfId: self.id };
}

/** null when the id is malformed or unknown. */
export async function getAdminMember(id: string): Promise<{ member: AdminMember; orders: MemberOrder[]; isSelf: boolean } | null> {
  const self = await requireAdmin();
  if (!userIdSchema.safeParse(id).success) return null;
  const supabase = await createClient();
  const [profile, orders] = await Promise.all([
    supabase.rpc("admin_get_user", { p_user_id: id }),
    supabase.from("orders").select("id, order_number, status, total, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(10),
  ]);
  if (profile.error) throw new Error(`admin user: ${profile.error.code} ${profile.error.message}`);
  if (orders.error) throw new Error(`admin user orders: ${orders.error.code} ${orders.error.message}`);
  const row = profile.data[0];
  if (!row) return null;
  return {
    member: toMember(row),
    isSelf: row.id === self.id,
    orders: orders.data.map((o) => ({ id: o.id, orderNumber: o.order_number, status: o.status, total: o.total, createdAt: o.created_at })),
  };
}
