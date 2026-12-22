import "server-only";

import { orderNumberSchema, toMedia, toShippingSnapshot } from "@/features/orders";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pageRange, toIlikePattern } from "../table/params";
import type { OrderListParams } from "./schemas";
import type { AdminOrderDetail, AdminOrderRow, AdminStatusEvent } from "./types";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Unpaid orders past their window are cancelled first, so no stale 待付款 is shown. */
async function expireStale(supabase: Client) {
  const { error } = await supabase.rpc("expire_pending_orders");
  if (error) console.error("[admin orders] expire_pending_orders", error.code, error.message);
}

/** Newest first. Admins read every order (RLS `orders_select_own_or_admin`). */
export async function listAdminOrders(params: OrderListParams): Promise<{ rows: AdminOrderRow[]; total: number }> {
  await requireAdmin();
  const supabase = await createClient();
  await expireStale(supabase);
  const { from, to } = pageRange(params.page);

  let query = supabase
    .from("orders")
    .select("id, order_number, status, total, contact_email, shipping_address, created_at, profiles(display_name), order_items(quantity)", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);
  if (params.status === "to_ship") query = query.in("status", ["paid", "processing"]);
  else if (params.status) query = query.eq("status", params.status);

  const pattern = toIlikePattern(params.q);
  if (pattern) {
    query = query.or(`order_number.ilike.${pattern},contact_email.ilike.${pattern},shipping_address->>recipient_name.ilike.${pattern}`);
  }

  const { data, error, count } = await query;
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0 };
  if (error) throw new Error(`admin orders: ${error.code} ${error.message}`);

  return {
    total: count ?? 0,
    rows: data.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      total: o.total,
      itemCount: o.order_items.reduce((n, i) => n + i.quantity, 0),
      customerName: o.profiles?.display_name ?? null,
      email: o.contact_email,
      recipient: toShippingSnapshot(o.shipping_address)?.recipientName ?? null,
      createdAt: o.created_at,
    })),
  };
}

/** null when the number is malformed or unknown. */
export async function getAdminOrder(orderNumber: string): Promise<AdminOrderDetail | null> {
  await requireAdmin();
  if (!orderNumberSchema.safeParse(orderNumber).success) return null;
  const supabase = await createClient();
  await expireStale(supabase);

  const { data: o, error } = await supabase
    .from("orders")
    .select(
      `id, order_number, user_id, status, subtotal, discount_total, shipping_fee, total, coupon_code, shipping_method,
       shipping_address, contact_email, customer_note, payment_reference, cancel_reason, tracking_number,
       created_at, expires_at, paid_at, shipped_at, delivered_at,
       profiles(display_name),
       order_items(id, variant_id, product_slug, product_name, variant_name, unit_price, quantity, line_total, media),
       order_status_history(id, from_status, to_status, note, changed_by, created_at)`,
    )
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (error) throw new Error(`admin order: ${error.code} ${error.message}`);
  if (!o) return null;

  // changed_by points at profiles, but the embed would be ambiguous with orders.user_id: look names up.
  const staffIds = [...new Set(o.order_status_history.map((h) => h.changed_by).filter((id): id is string => id !== null && id !== o.user_id))];
  const names = new Map<string, string>();
  if (staffIds.length) {
    const { data: people, error: peopleError } = await supabase.from("profiles").select("id, display_name").in("id", staffIds);
    if (peopleError) throw new Error(`admin order people: ${peopleError.code} ${peopleError.message}`);
    for (const p of people) names.set(p.id, p.display_name ?? "");
  }
  const by = (id: string | null): AdminStatusEvent["by"] =>
    id === null ? { kind: "system" } : id === o.user_id ? { kind: "customer" } : { kind: "staff", name: names.get(id) || "—" };

  return {
    id: o.id,
    orderNumber: o.order_number,
    userId: o.user_id,
    status: o.status,
    subtotal: o.subtotal,
    discountTotal: o.discount_total,
    shippingFee: o.shipping_fee,
    total: o.total,
    couponCode: o.coupon_code,
    shippingMethod: o.shipping_method,
    shipping: toShippingSnapshot(o.shipping_address),
    customerNote: o.customer_note,
    paymentReference: o.payment_reference,
    cancelReason: o.cancel_reason,
    trackingNumber: o.tracking_number,
    customerName: o.profiles?.display_name ?? null,
    email: o.contact_email,
    createdAt: o.created_at,
    expiresAt: o.expires_at,
    paidAt: o.paid_at,
    shippedAt: o.shipped_at,
    deliveredAt: o.delivered_at,
    lines: o.order_items.map((i) => ({
      id: i.id,
      variantId: i.variant_id,
      productSlug: i.product_slug,
      productName: i.product_name,
      variantName: i.variant_name,
      unitPrice: i.unit_price,
      quantity: i.quantity,
      lineTotal: i.line_total,
      ...toMedia(i.media),
    })),
    history: [...o.order_status_history]
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id)
      .map((h) => ({ id: h.id, fromStatus: h.from_status, toStatus: h.to_status, note: h.note, by: by(h.changed_by), createdAt: h.created_at })),
  };
}
