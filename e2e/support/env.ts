import { readFileSync } from "node:fs";

/** Loads .env.local the same way the db:verify-* scripts do. Values are never printed. */
export function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
        if (m?.[1] && !(m[1] in process.env)) process.env[m[1]] = (m[2] ?? "").replace(/^["']|["']$/g, "");
      }
    } catch {
      // optional file
    }
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const missing = Object.entries({ NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable, SUPABASE_SECRET_KEY: secret })
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (!url || !publishable || !secret) throw new Error(`E2E needs these variables in .env.local: ${missing.join(", ")}`);
  return { url, publishable, secret };
}
