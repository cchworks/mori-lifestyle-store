// Checks that .env.local points at a reachable Supabase project with valid keys.
// Prints no key values. Usage: npm run db:check
import { readFileSync } from "node:fs";

function loadEnvFile(path) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* file is optional */
  }
}
loadEnvFile(".env.local");
loadEnvFile(".env");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
let failed = false;
const report = (ok, label, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed = true;
};

report(Boolean(url && /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)), "NEXT_PUBLIC_SUPABASE_URL", url ? new URL(url).host : "missing");
// Masked keys copied from the Dashboard look right but are too short; real keys are ~40+ characters.
report(Boolean(publishable?.startsWith("sb_publishable_") && publishable.length >= 40), "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY format", publishable ? `sb_publishable_… (${publishable.length} chars)` : "missing");
if (secret) report(secret.startsWith("sb_secret_") && secret.length >= 40, "SUPABASE_SECRET_KEY format", `sb_secret_… (${secret.length} chars${secret.length < 40 ? " — looks masked/truncated: use the copy button in Dashboard → API Keys" : ""})`);
else console.log("SKIP  SUPABASE_SECRET_KEY — not set (needed later for seeding only)");

if (url && publishable) {
  try {
    const res = await fetch(new URL("/auth/v1/settings", url), { headers: { apikey: publishable } });
    report(res.ok, "Auth API reachable with publishable key", `HTTP ${res.status}`);
    if (res.ok) {
      const s = await res.json();
      console.log(`INFO  email signup: ${s.external?.email ? "enabled" : "disabled"}, auto-confirm: ${s.mailer_autoconfirm ? "on" : "off"}`);
    }
  } catch (e) {
    report(false, "Auth API reachable", e instanceof Error ? e.message : String(e));
  }
}

process.exitCode = failed ? 1 : 0; // not process.exit(): it trips a libuv assertion on Windows right after fetch
