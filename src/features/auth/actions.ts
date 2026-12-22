"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { getPublicEnv } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessages, toAuthErrorCode, type AuthErrorCode, type AuthErrorLike } from "./errors";
import { forgotPasswordSchema, resetPasswordSchema, signInSchema, signUpSchema } from "./schemas";

/**
 * Auth Server Actions. Every input is re-parsed here with the same Zod schema
 * as the form. Sessions live in HttpOnly-capable cookies set by @supabase/ssr;
 * only the publishable key is used — no secret key in this module.
 */

type AuthResult<T> = ActionResult<T, AuthErrorCode>;

const invalid = (error: z.ZodError) =>
  fail("INVALID_INPUT" as const, authErrorMessages.INVALID_INPUT, z.flattenError(error).fieldErrors as Record<string, string[]>);

const authFail = (error: AuthErrorLike) => {
  const code = toAuthErrorCode(error);
  return fail(code, authErrorMessages[code]);
};

/** Where links in auth emails land. Must be listed in Supabase → Auth → URL Configuration. */
const callbackUrl = (next: string) =>
  `${getPublicEnv().NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`;

export async function signInAction(input: unknown): Promise<AuthResult<never>> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { email, password, next } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return authFail(error);

  redirect(safeNextPath(next));
}

export interface SignUpOutcome {
  /** The email to show in "check your inbox". Same answer whether or not it was already registered. */
  email: string;
}

export async function signUpAction(input: unknown): Promise<AuthResult<SignUpOutcome>> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { displayName, email, password, next } = parsed.data;
  const destination = safeNextPath(next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Read by the handle_new_user trigger; role is never taken from metadata.
      data: { display_name: displayName },
      emailRedirectTo: callbackUrl(destination === "/account" ? "/account?welcome=1" : destination),
    },
  });
  if (error) return authFail(error);

  // Email confirmation off → already signed in.
  if (data.session) redirect(destination);

  // Confirmation on: Supabase answers the same way for new and existing emails
  // (no account enumeration), and so do we.
  return ok({ email });
}

export async function requestPasswordResetAction(input: unknown): Promise<AuthResult<{ email: string }>> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { email } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: callbackUrl("/reset-password") });
  // Only rate limits are surfaced; anything else would reveal whether the email exists.
  if (error && toAuthErrorCode(error) === "RATE_LIMITED") return authFail(error);
  return ok({ email });
}

export async function updatePasswordAction(input: unknown): Promise<AuthResult<never>> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const user = await getCurrentUser();
  if (!user) return fail("SESSION_EXPIRED", authErrorMessages.SESSION_EXPIRED);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return authFail(error);

  redirect("/account?updated=password");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
