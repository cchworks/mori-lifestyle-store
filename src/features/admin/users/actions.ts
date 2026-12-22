"use server";

import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getAdminUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { fromAdminDbError, type AdminErrorCode } from "../errors";
import { setUserRoleSchema, type UserRole } from "./schemas";

/**
 * Grants or removes admin. admin_set_user_role refuses the caller's own account
 * (so one admin always remains); the change applies on the member's next request.
 */
export async function setUserRoleAction(input: unknown): Promise<ActionResult<{ role: UserRole }, AdminErrorCode>> {
  const parsed = setUserRoleSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", t.admin.errors.invalidInput, z.flattenError(parsed.error).fieldErrors as Record<string, string[]>);
  const admin = await getAdminUser();
  if (!admin) return fail("FORBIDDEN", t.admin.errors.forbidden);
  if (admin.id === parsed.data.userId) return fail("CANNOT_CHANGE_SELF", t.admin.users.errors.self);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_set_user_role", { p_user_id: parsed.data.userId, p_role: parsed.data.role });
  if (error) {
    const mapped = fromAdminDbError("admin_set_user_role", error);
    return fail(mapped.code, mapped.message);
  }
  return ok({ role: data });
}
