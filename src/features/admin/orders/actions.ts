"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/queries";
import type { OrderStatus } from "@/features/orders";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getAdminUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { fromAdminDbError, type AdminErrorCode } from "../errors";
import { setTrackingSchema, updateOrderStatusSchema } from "./schemas";

const invalid = (error: z.ZodError) => fail("INVALID_INPUT" as const, t.admin.errors.invalidInput, z.flattenError(error).fieldErrors as Record<string, string[]>);

/**
 * Moves an order one step along the state machine. The browser sends only the
 * target status; admin_update_order_status locks the order, checks the move
 * and returns stock on cancel / refund-before-shipping.
 */
export async function updateOrderStatusAction(input: unknown): Promise<ActionResult<{ status: OrderStatus }, AdminErrorCode>> {
  const parsed = updateOrderStatusSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return fail("FORBIDDEN", t.admin.errors.forbidden);

  const { orderId, status, note, tracking } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_update_order_status", {
    p_order_id: orderId,
    p_status: status,
    ...(note ? { p_note: note } : {}),
    ...(tracking ? { p_tracking: tracking } : {}),
  });
  if (error) {
    const mapped = fromAdminDbError("admin_update_order_status", error);
    if (mapped.code === "TRACKING_REQUIRED") return fail(mapped.code, mapped.message, { tracking: [mapped.message] });
    if (mapped.code === "INVALID_NOTE") return fail(mapped.code, mapped.message, { note: [mapped.message] });
    return fail(mapped.code, mapped.message);
  }
  // Cancel / refund change stock and sold counts, which the storefront shows.
  if (status === "cancelled" || status === "refunded") updateTag(CATALOG_TAG);
  return ok({ status: data });
}

/** Fixes a mistyped tracking number (shipped / delivered orders only). */
export async function setTrackingNumberAction(input: unknown): Promise<ActionResult<{ tracking: string }, AdminErrorCode>> {
  const parsed = setTrackingSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return fail("FORBIDDEN", t.admin.errors.forbidden);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_tracking_number", { p_order_id: parsed.data.orderId, p_tracking: parsed.data.tracking });
  if (error) {
    const mapped = fromAdminDbError("admin_set_tracking_number", error);
    if (mapped.code === "TRACKING_REQUIRED") return fail(mapped.code, mapped.message, { tracking: [mapped.message] });
    return fail(mapped.code, mapped.message);
  }
  return ok({ tracking: parsed.data.tracking });
}
