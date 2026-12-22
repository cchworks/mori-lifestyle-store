import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export interface SessionResult {
  /** Pass-through response carrying any refreshed auth cookies. */
  response: NextResponse;
  /** Verified user id (JWT `sub`), or null when signed out / invalid. */
  userId: string | null;
  /** Copies refreshed auth cookies and cache headers onto another response (redirect / rewrite). */
  carry: <T extends NextResponse>(target: T) => T;
  /** Asks the database (is_admin()) whether the verified user is an admin. False when signed out. */
  isAdmin: () => Promise<boolean>;
}

/** Supabase auth cookies are named `sb-<project-ref>-auth-token` (possibly chunked: `.0`, `.1`, …). */
export const hasAuthCookie = (request: NextRequest) =>
  request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));

/**
 * Proxy step (Next.js 16 `proxy.ts`, formerly middleware): refreshes the
 * Supabase session once per request and returns the verified user id.
 * `getClaims()` verifies the JWT signature (never trust `getSession()` here).
 */
export async function updateSession(request: NextRequest): Promise<SessionResult> {
  const pending: { name: string; value: string; options: Parameters<NextResponse["cookies"]["set"]>[2] }[] = [];
  const pendingHeaders: Record<string, string> = {};
  let response = NextResponse.next({ request });

  const carry = <T extends NextResponse>(target: T): T => {
    for (const { name, value, options } of pending) target.cookies.set(name, value, options);
    for (const [key, value] of Object.entries(pendingHeaders)) target.headers.set(key, value);
    return target;
  };

  // Signed-out visitors have nothing to refresh: skip the work entirely.
  if (!hasAuthCookie(request)) return { response, userId: null, carry, isAdmin: async () => false };

  const env = getPublicEnv();
  const supabase = createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        // Server Components downstream read the refreshed values from the request…
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        // …and the browser stores them from the response.
        for (const c of cookiesToSet) pending.push(c);
        Object.assign(pendingHeaders, headers);
        carry(response);
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const sub = !error && typeof data?.claims.sub === "string" ? data.claims.sub : null;
  const isAdmin = async () => {
    if (!sub) return false;
    const { data: admin, error: rpcError } = await supabase.rpc("is_admin");
    return !rpcError && admin === true;
  };
  return { response, userId: sub, carry, isAdmin };
}
