import { z } from "zod";

/**
 * Public environment (safe for the browser). Only `NEXT_PUBLIC_*` values live
 * here; server secrets are in `env.server.ts` (`server-only`).
 *
 * `process.env.NEXT_PUBLIC_X` must be written out in full so Next.js can inline it.
 * Parsing is lazy: the catalog still runs on mock data, so a missing Supabase
 * config fails only the code that actually needs Supabase, with a clear message.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url({ error: "NEXT_PUBLIC_SUPABASE_URL 未設定或格式錯誤（Project Settings → API）" }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string({ error: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 未設定" })
    .min(20, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 格式錯誤")
    .refine((k) => !k.startsWith("sb_secret_"), "不可把 secret key 放進 NEXT_PUBLIC_ 變數"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

const withScheme = (host: string) => (/^https?:\/\//.test(host) ? host : `https://${host}`);

/**
 * The site's public origin, without a trailing slash. Order:
 * 1. `NEXT_PUBLIC_SITE_URL` (set it to the real domain in production),
 * 2. on Vercel, the project's production domain (production builds) or this deployment's URL (previews),
 * 3. `http://localhost:3000` for local development.
 * Auth emails, canonical URLs, the sitemap and JSON-LD all use it.
 */
export function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const production =
    process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL : undefined;
  const vercelHost = production || process.env.NEXT_PUBLIC_VERCEL_URL;
  if (vercelHost) return withScheme(vercelHost).replace(/\/$/, "");
  return "http://localhost:3000";
}

let cached: PublicEnv | undefined;

export function getPublicEnv(): PublicEnv {
  if (cached) return cached;
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: resolveSiteUrl(),
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined,
  });
  if (!parsed.success) {
    throw new Error(`環境變數設定有誤（請檢查 .env.local）：\n${z.prettifyError(parsed.error)}`);
  }
  cached = parsed.data;
  return cached;
}
