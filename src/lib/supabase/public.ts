import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Cookie-less server client with the publishable key (acts as `anon`, RLS applies).
 * For public data read inside `use cache` functions, where cookies are not allowed
 * and per-user results must never be cached. Not for anything user-specific.
 */
export function createPublicClient() {
  const env = getPublicEnv();
  return createSupabaseClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
