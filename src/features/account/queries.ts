import "server-only";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toProfile, type Profile } from "./types";

/**
 * The signed-in member's own profile. The id comes from the verified session,
 * never from the caller, and RLS limits the select to that row anyway.
 * Per-request (reads cookies) — call inside <Suspense>.
 */
export async function getMyProfile(): Promise<Profile> {
  const user = await requireUser("/account");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, phone, created_at")
    .eq("id", user.id)
    .single();

  // A missing profile means the migration/trigger is not in place — surface it (error boundary), never fake one.
  if (error) throw new Error(`profiles: ${error.code ?? ""} ${error.message}`);
  return toProfile(data, user.email);
}
