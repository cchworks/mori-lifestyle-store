"use server";

import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getAdminUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { fromAdminDbError, type AdminErrorCode } from "../errors";
import { couponFormSchema, couponIdSchema, setCouponActiveSchema, toCouponPayload } from "./schemas";

/**
 * Coupon mutations: getAdminUser() here, private.assert_admin() in each RPC.
 * Coupons never reach the storefront cache (checkout reads them live).
 */
type Result<T> = Promise<ActionResult<T, AdminErrorCode>>;

const forbidden = () => fail("FORBIDDEN" as const, t.admin.errors.forbidden);
const invalid = (error?: z.ZodError) =>
  fail("INVALID_INPUT" as const, t.admin.errors.invalidInput, error ? (z.flattenError(error).fieldErrors as Record<string, string[]>) : undefined);

const FIELD_FOR: Partial<Record<AdminErrorCode, string>> = {
  COUPON_CODE_TAKEN: "code",
  COUPON_IN_USE: "code",
  COUPON_LIMIT_TOO_LOW: "usageLimit",
};

/** Create (couponId null) or update a coupon. */
export async function saveCouponAction(couponId: string | null, input: unknown): Result<{ id: string }> {
  if (couponId !== null && !couponIdSchema.safeParse(couponId).success) return invalid();
  const parsed = couponFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_save_coupon", {
    // A new coupon has no id yet; the SQL function treats null as "create".
    p_coupon_id: couponId as string,
    p_coupon: toCouponPayload(parsed.data),
  });
  if (error) {
    const mapped = fromAdminDbError("admin_save_coupon", error);
    const field = FIELD_FOR[mapped.code];
    return fail(mapped.code, mapped.message, field ? { [field]: [mapped.message] } : undefined);
  }
  return ok({ id: data });
}

/** Turn a coupon on or off without opening the form (keeps every other value). */
export async function setCouponActiveAction(input: unknown): Result<null> {
  const parsed = setCouponActiveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data: c, error: readError } = await supabase
    .from("coupons")
    .select("code, description, discount_type, discount_value, max_discount_amount, min_subtotal, usage_limit, per_user_limit, starts_at, ends_at")
    .eq("id", parsed.data.couponId)
    .maybeSingle();
  if (readError) {
    const mapped = fromAdminDbError("coupon read", readError);
    return fail(mapped.code, mapped.message);
  }
  if (!c) return fail("NOT_FOUND", t.admin.coupons.errors.notFound);

  const { error } = await supabase.rpc("admin_save_coupon", {
    p_coupon_id: parsed.data.couponId,
    p_coupon: { ...c, is_active: parsed.data.isActive },
  });
  if (error) {
    const mapped = fromAdminDbError("admin_save_coupon", error);
    return fail(mapped.code, mapped.message);
  }
  return ok(null);
}

/** Only never-used coupons can be deleted (the database refuses otherwise). */
export async function deleteCouponAction(input: unknown): Result<null> {
  const parsed = z.object({ couponId: couponIdSchema }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_coupon", { p_coupon_id: parsed.data.couponId });
  if (error) {
    const mapped = fromAdminDbError("admin_delete_coupon", error);
    return fail(mapped.code, mapped.message);
  }
  return ok(null);
}
