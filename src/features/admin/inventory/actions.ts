"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/queries";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getAdminUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { fromAdminDbError, type AdminErrorCode } from "../errors";
import { adjustStockSchema } from "./schemas";

/**
 * Stock changes go only through admin_adjust_inventory: it locks the variant,
 * computes the new stock, refuses negatives and logs the change.
 */
export async function adjustStockAction(input: unknown): Promise<ActionResult<{ stock: number }, AdminErrorCode>> {
  const parsed = adjustStockSchema.safeParse(input);
  if (!parsed.success) {
    return fail("INVALID_INPUT", t.admin.errors.invalidInput, z.flattenError(parsed.error).fieldErrors as Record<string, string[]>);
  }
  if (!(await getAdminUser())) return fail("FORBIDDEN", t.admin.errors.forbidden);

  const { variantId, reason, quantity, note } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_adjust_inventory", {
    p_variant_id: variantId,
    p_reason: reason,
    p_quantity: quantity,
    p_note: note,
  });
  if (error) {
    const mapped = fromAdminDbError("admin_adjust_inventory", error);
    if (mapped.code === "STOCK_NEGATIVE" || mapped.code === "NO_CHANGE") return fail(mapped.code, mapped.message, { quantity: [mapped.message] });
    return fail(mapped.code, mapped.message);
  }
  // Stock shows on the storefront (sold-out badges, purchase limits).
  updateTag(CATALOG_TAG);
  return ok({ stock: data });
}
