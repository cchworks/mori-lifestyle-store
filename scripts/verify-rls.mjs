// Live RLS check for public.profiles against the linked Supabase project.
// Creates two temporary, pre-confirmed users with the secret key (no emails are
// sent), checks what each can see and change, then deletes them (profiles cascade).
// Prints no key values. Usage: npm run db:verify-rls
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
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

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !publishable || !secret) {
  console.error("FAIL  NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY must be set in .env.local");
  process.exitCode = 1;
} else {
  await run();
}

async function run() {
  const opts = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(url, secret, opts);
  const anon = createClient(url, publishable, opts);
  const password = `Rls-${randomUUID()}-9a`;
  const tag = randomUUID().slice(0, 8);
  const created = [];
  let failed = 0;
  const check = (ok, label, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
    if (!ok) failed++;
  };

  /** Reads made with the secret key are the ground truth: an error here is a failure, never "0 rows". */
  const adminRead = async (query, label) => {
    const { data, error } = await query;
    if (error) throw new Error(`admin read (${label}): ${error.code} ${error.message}`);
    return data;
  };

  try {
    const mk = async (name) => {
      const { data, error } = await admin.auth.admin.createUser({
        email: `rls-${name}-${tag}@example.com`,
        password,
        email_confirm: true,
        // `role` here must be ignored by the trigger.
        user_metadata: { display_name: `RLS ${name}`, role: "admin" },
      });
      if (error) throw new Error(`createUser ${name}: ${error.message}`);
      created.push(data.user.id);
      return data.user;
    };
    const userA = await mk("a");
    const userB = await mk("b");

    const profA = await adminRead(admin.from("profiles").select("display_name, role").eq("id", userA.id).single(), "profile A");
    check(profA?.display_name === "RLS a", "trigger creates a profile with the sign-up display name");
    check(profA?.role === "customer", "role from sign-up metadata is ignored", profA?.role);

    const a = createClient(url, publishable, opts);
    const { error: signInError } = await a.auth.signInWithPassword({ email: userA.email, password });
    check(!signInError, "member A signs in", signInError?.message);

    const { data: visible } = await a.from("profiles").select("id");
    check(visible?.length === 1 && visible[0].id === userA.id, "A sees only their own profile", `${visible?.length ?? 0} row(s)`);

    const { data: readB } = await a.from("profiles").select("id").eq("id", userB.id);
    check(readB?.length === 0, "A cannot read B's profile");

    const { data: updB } = await a.from("profiles").update({ display_name: "hacked" }).eq("id", userB.id).select("id");
    const bAfter = await adminRead(admin.from("profiles").select("display_name").eq("id", userB.id).single(), "profile B");
    check((updB?.length ?? 0) === 0 && bAfter?.display_name === "RLS b", "A cannot update B's profile");

    const { error: roleErr } = await a.from("profiles").update({ role: "admin" }).eq("id", userA.id);
    const aRole = await adminRead(admin.from("profiles").select("role").eq("id", userA.id).single(), "role A");
    check(Boolean(roleErr) && aRole?.role === "customer", "A cannot make themselves admin", roleErr?.code);

    const { data: own, error: ownErr } = await a.from("profiles").update({ display_name: "小花", phone: "0912345678" }).eq("id", userA.id).select("display_name, phone").single();
    check(!ownErr && own?.display_name === "小花" && own?.phone === "0912345678", "A can update their own name and phone", ownErr?.message);

    const { error: badPhone } = await a.from("profiles").update({ phone: "12345" }).eq("id", userA.id);
    check(Boolean(badPhone), "database rejects an invalid phone (CHECK)", badPhone?.code);

    const { error: insErr } = await a.from("profiles").insert({ id: randomUUID(), display_name: "x" });
    check(Boolean(insErr), "A cannot insert profiles", insErr?.code);

    const { data: delRows } = await a.from("profiles").delete().eq("id", userA.id).select("id");
    const aStill = await adminRead(admin.from("profiles").select("id").eq("id", userA.id), "profile A after delete");
    check((delRows?.length ?? 0) === 0 && aStill?.length === 1, "A cannot delete their profile through the API");

    const { data: anonRows, error: anonErr } = await anon.from("profiles").select("id");
    check(Boolean(anonErr) || anonRows?.length === 0, "signed-out visitors see no profiles", anonErr?.code ?? `${anonRows?.length} rows`);

    const { data: anonAdmin, error: anonAdminErr } = await anon.rpc("is_admin");
    check(Boolean(anonAdminErr) || anonAdmin === false, "signed-out visitors cannot use is_admin()", anonAdminErr?.code);

    const { data: aIsAdmin } = await a.rpc("is_admin");
    check(aIsAdmin === false, "is_admin() is false for a customer");
  } catch (e) {
    check(false, "unexpected error", e instanceof Error ? e.message : String(e));
  } finally {
    for (const id of created) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) console.log(`WARN  could not delete temporary user ${id}: ${error.message}`);
    }
    if (created.length) {
      const { data: left, error } = await admin.from("profiles").select("id").in("id", created);
      check(!error && left.length === 0, "temporary users and their profiles removed", error ? `${error.code} ${error.message}` : "");
    }
  }

  console.log(failed ? `\n${failed} check(s) failed` : "\nAll RLS checks passed");
  process.exitCode = failed ? 1 : 0;
}
