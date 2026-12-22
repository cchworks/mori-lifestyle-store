import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Per-request server client acting as the signed-in user (cookie session, RLS applies).
 * Authorize with `supabase.auth.getClaims()` / `getUser()`, never `getSession()`.
 * Reading cookies makes the caller dynamic: use it inside <Suspense> or in actions.
 * supabase-js reads Date.now() while loading the session; `io()` keeps that out of
 * (runtime-prefetch) prerenders. It resolves immediately during a request.
 */
export async function createClient() {
  const env = getPublicEnv();
  const cookieStore = await cookies();
  await io();

  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Session refresh in proxy.ts (added with auth in Phase 3) writes them instead.
        }
      },
    },
  });
}
