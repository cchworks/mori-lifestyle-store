import { existsSync, unlinkSync } from "node:fs";
import { serviceClient, signedInClient } from "./support/supabase";
import { readState, STATE_FILE } from "./support/state";

/**
 * Puts the shared database back: releases or refunds every order the run
 * created (stock and sold counts return through the normal DB functions),
 * then deletes the orders, test products and temporary accounts.
 */
export default async function globalTeardown() {
  if (!existsSync(STATE_FILE)) return;
  const s = readState();
  const svc = serviceClient();
  const userIds = [s.customerA.id, s.customerB.id, s.admin.id];
  const problems: string[] = [];

  const admin = await signedInClient(s.admin.email, s.password).catch(() => null);
  const orders = await svc.from("orders").select("id, status, user_id").in("user_id", userIds);
  for (const o of orders.data ?? []) {
    if (!admin) break;
    if (o.status === "pending_payment") {
      const r = await admin.rpc("admin_update_order_status", { p_order_id: o.id, p_status: "cancelled" });
      if (r.error) problems.push(`cancel ${o.id}: ${r.error.message}`);
    } else if (o.status === "paid" || o.status === "processing") {
      const r = await admin.rpc("admin_update_order_status", { p_order_id: o.id, p_status: "refunded" });
      if (r.error) problems.push(`refund ${o.id}: ${r.error.message}`);
    }
  }
  await svc.from("orders").delete().in("user_id", userIds);
  await svc.from("products").delete().like("slug", `e2e-${s.tag}%`);
  for (const id of userIds) {
    const r = await svc.auth.admin.deleteUser(id);
    if (r.error) problems.push(`delete user: ${r.error.message}`);
  }
  unlinkSync(STATE_FILE);
  if (problems.length) throw new Error(`E2E cleanup incomplete:\n${problems.join("\n")}`);
}
