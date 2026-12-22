import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * PKCE landing for links in Supabase's default email templates
 * ({{ .ConfirmationURL }} → Supabase verifies → here with ?code=).
 * The code verifier cookie lives in the browser that started the flow, so
 * this works when the email is opened in that same browser; /auth/confirm
 * (token hash) works across devices.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }

  return NextResponse.redirect(new URL(next === "/reset-password" ? "/reset-password" : "/login?error=link", request.url));
}
