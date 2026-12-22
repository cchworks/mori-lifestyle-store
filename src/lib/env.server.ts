import "server-only";

import { z } from "zod";

/**
 * Server-only secrets. Importing this file from a Client Component fails the build.
 * The secret key bypasses RLS: use it only in webhooks, cron and seeding scripts.
 */
const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: z
    .string({ error: "SUPABASE_SECRET_KEY 未設定" })
    .startsWith("sb_secret_", "SUPABASE_SECRET_KEY 應以 sb_secret_ 開頭"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({ SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || undefined });
  if (!parsed.success) throw new Error(`伺服器環境變數設定有誤：\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}
