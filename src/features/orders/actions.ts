"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { checkoutErrorMessage, fromDbError, orderIdSchema, type CheckoutErrorCode } from "@/features/checkout";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PaymentOutcome = "paid" | "declined" | "expired";

/**
 * Simulated payment (decision A1). The DB function checks ownership, status
 * and expiry; a success marks the order paid in the same transaction.
 */
export async function payOrderSimulatedAction(input: unknown): Promise<ActionResult<{ outcome: PaymentOutcome }, CheckoutErrorCode>> {
  const parsed = z.object({ orderId: orderIdSchema, succeed: z.boolean() }).safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", checkoutErrorMessage("INVALID_INPUT"));
  if (!(await getCurrentUser())) return fail("SESSION_EXPIRED", checkoutErrorMessage("SESSION_EXPIRED"));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pay_order_simulated", { p_order_id: parsed.data.orderId, p_succeed: parsed.data.succeed });
  if (error) {
    const mapped = fromDbError("pay_order_simulated", error);
    return fail(mapped.code, mapped.message);
  }
  const result = z.object({ status: z.string(), declined: z.boolean().optional(), expired: z.boolean().optional() }).safeParse(data);
  if (!result.success) return fail("UNKNOWN", checkoutErrorMessage("UNKNOWN"));

  refresh();
  const outcome: PaymentOutcome = result.data.expired ? "expired" : result.data.declined ? "declined" : "paid";
  return ok({ outcome });
}

/** Member cancels a pending order; stock and coupon usage are released in the DB. */
export async function cancelOrderAction(input: unknown): Promise<ActionResult<null, CheckoutErrorCode>> {
  const parsed = z.object({ orderId: orderIdSchema }).safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", checkoutErrorMessage("INVALID_INPUT"));
  if (!(await getCurrentUser())) return fail("SESSION_EXPIRED", checkoutErrorMessage("SESSION_EXPIRED"));

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_order", { p_order_id: parsed.data.orderId });
  if (error) {
    const mapped = fromDbError("cancel_order", error);
    return fail(mapped.code, mapped.message);
  }
  refresh();
  return ok(null);
}
