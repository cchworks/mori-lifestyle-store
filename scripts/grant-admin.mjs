// Grants (or revokes) the admin role for an existing, confirmed account.
// Runs on your machine with SUPABASE_SECRET_KEY from .env.local; prints no key values.
// The role cannot be changed from the website: profiles.role is protected by the
// protect_profile_role trigger, which only lets the server-side secret key through.
//
// Usage:
//   npm run admin:grant -- you@example.com
//   npm run admin:grant -- you@example.com --revoke
//   npm run admin:grant -- you@example.com --confirm   (also marks the email as confirmed,
//     for your own account when the confirmation link expired; use only for addresses you own)
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const file of [".env.local", ".env"]) {
  try {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* optional */
  }
}

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
const revoke = args.includes("--revoke");
const confirm = args.includes("--confirm");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run admin:grant -- <email> [--revoke] [--confirm]");
  process.exitCode = 1;
} else if (!url || !secret) {
  console.error("FAIL  NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local");
  process.exitCode = 1;
} else {
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  let user = null;
  for (let page = 1; !user; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      console.error(`FAIL  listUsers: ${error.message}`);
      process.exitCode = 1;
      break;
    }
    user = data.users.find((u) => u.email?.toLowerCase() === email) ?? null;
    if (data.users.length < 200) break;
  }

  if (!process.exitCode) {
    if (!user) {
      console.error("FAIL  No account with that email. Register on the site first, then run this again.");
      process.exitCode = 1;
    } else if (!user.email_confirmed_at && !confirm) {
      console.error("FAIL  That account has not confirmed its email yet. Confirm it first, or add --confirm if this is your own address.");
      process.exitCode = 1;
    } else {
      if (!user.email_confirmed_at) {
        const { error } = await admin.auth.admin.updateUserById(user.id, { email_confirm: true });
        if (error) {
          console.error(`FAIL  confirm email: ${error.message}`);
          process.exitCode = 1;
        } else {
          console.log("OK    email marked as confirmed. You can now sign in with your password.");
        }
      }
    }
    if (!process.exitCode && user && (user.email_confirmed_at || confirm)) {
      const role = revoke ? "customer" : "admin";
      const { data, error } = await admin.from("profiles").update({ role }).eq("id", user.id).select("role").single();
      if (error) {
        console.error(`FAIL  ${error.code ?? ""} ${error.message}`);
        process.exitCode = 1;
      } else {
        console.log(`OK    role is now "${data.role}". It takes effect on the next page load (no new sign-in needed).`);
      }
    }
  }
}
