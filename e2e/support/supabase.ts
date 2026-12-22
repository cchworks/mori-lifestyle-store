import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database";
import { loadEnv } from "./env";

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

/** Secret-key client: test setup and cleanup only (bypasses RLS). */
export function serviceClient() {
  const env = loadEnv();
  return createClient<Database>(env.url, env.secret, opts);
}

/** A member's own client (publishable key + their session): everything it reads goes through RLS. */
export async function signedInClient(email: string, password: string) {
  const env = loadEnv();
  const client = createClient<Database>(env.url, env.publishable, opts);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign-in failed for a test user: ${error.message}`);
  return client;
}
