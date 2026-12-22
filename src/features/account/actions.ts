"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "./schemas";
import { toProfile, type Profile } from "./types";

export type ProfileErrorCode = "INVALID_INPUT" | "SESSION_EXPIRED" | "UNKNOWN";

/**
 * Updates the caller's own profile. Authorises itself (session re-read here,
 * id taken from it), and only display_name / phone are written — role is
 * neither accepted nor writable (column grants + trigger in the migration).
 */
export async function updateProfileAction(input: unknown): Promise<ActionResult<Profile, ProfileErrorCode>> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return fail("INVALID_INPUT", t.auth.errors.invalidInput, z.flattenError(parsed.error).fieldErrors as Record<string, string[]>);
  }

  const user = await getCurrentUser();
  if (!user) return fail("SESSION_EXPIRED", t.auth.errors.sessionExpired);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, phone: parsed.data.phone })
    .eq("id", user.id)
    .select("id, display_name, phone, created_at")
    .single();

  if (error) {
    console.error("updateProfileAction", error.code, error.message);
    return fail("UNKNOWN", t.auth.errors.unknown);
  }

  refresh(); // re-render the greeting with the new name
  return ok(toProfile(data, user.email));
}
