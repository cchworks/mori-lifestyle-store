import "server-only";

import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { loginHref } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * Data Access Layer for the session (Next.js authentication guide).
 * `getClaims()` verifies the JWT signature; `getSession()` is never used to
 * authorize. Reads cookies, so callers must sit inside <Suspense> (Cache Components).
 */
export interface CurrentUser {
  id: string;
  email: string | null;
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return null;
  const { sub, email } = data.claims;
  if (typeof sub !== "string") return null;
  return { id: sub, email: typeof email === "string" ? email : null };
});

/** For pages and actions behind login. Proxy redirects first; this is the real check. */
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginHref(nextPath));
  return user;
}

/** is_admin() in the database (role lives in profiles, protected by a trigger). */
export const getIsAdmin = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_admin");
  return !error && data === true;
});

/** Signed-in admin, or null. For Server Actions (they return FORBIDDEN instead of throwing). */
export async function getAdminUser(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user && (await getIsAdmin()) ? user : null;
}

/**
 * For admin pages. Non-admins get the not-found page, so the back office is
 * not advertised (PRD FR-ADM). Proxy already answers with a real 404; this is
 * the authoritative check, and the database re-checks every write.
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getAdminUser();
  if (!user) notFound();
  return user;
}
