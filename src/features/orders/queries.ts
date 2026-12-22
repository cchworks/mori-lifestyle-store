import "server-only";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { OrderDetail, OrderListItem } from "./types";
import { orderNumberSchema, toMedia, toShippingSnapshot } from "./utils";

/**
 * Member order reads. RLS returns only the caller's own orders (or all for
 * admins); `requireUser` is the page-level check, the policy is the boundary.
 * Stale pending orders are expired first so statuses are never out of date.
 */
async function expireStale(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { error } = await supabase.rpc("expire_pending_orders");
  if (error) console.error("[orders] expire_pending_orders", error.code, error.message);
}

export async function listMyOrders(): Promise<OrderListItem[]> {
  const user = await requireUser("/account/orders");
  const supabase = await createClient();
  await expireStale(supabase);
  const { data, error } = await supabase
    .from("orders")
    .select("id, order_number, status, total, created_at, expires_at, order_items(product_name, quantity, media)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`orders: ${error.code} ${error.message}`);

  return data.map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    status: o.status,
    total: o.total,
    itemCount: o.order_items.reduce((n, i) => n + i.quantity, 0),
    createdAt: o.created_at,
    expiresAt: o.expires_at,
    previews: o.order_items.slice(0, 3).map((i) => ({ name: i.product_name, ...toMedia(i.media) })),
  }));
}

/** null when the number is malformed, unknown or not the caller's (filter + RLS). */
export async function getMyOrder(orderNumber: string, nextPath = "/account/orders"): Promise<OrderDetail | null> {
  const user = await requireUser(nextPath);
  if (!orderNumberSchema.safeParse(orderNumber).success) return null;
  const supabase = await createClient();
  await expireStale(supabase);
  const { data: o, error } = await supabase
    .from("orders")
    .select(
      `id, order_number, status, subtotal, discount_total, shipping_fee, total, coupon_code, shipping_method,
       shipping_address, customer_note, payment_reference, cancel_reason, tracking_number, created_at, expires_at, paid_at,
       order_items(id, variant_id, product_slug, product_name, variant_name, unit_price, quantity, line_total, media),
       order_status_history(id, from_status, to_status, note, created_at)`,
    )
    .eq("order_number", orderNumber)
    // RLS also lets admins read every order; the member pages show only the caller's own.
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`order: ${error.code} ${error.message}`);
  if (!o) return null;

  return {
    id: o.id,
    orderNumber: o.order_number,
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
    createdAt: o.created_at,
    expiresAt: o.expires_at,
    paidAt: o.paid_at,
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
      .map((h) => ({ id: h.id, fromStatus: h.from_status, toStatus: h.to_status, note: h.note, createdAt: h.created_at })),
  };
}
