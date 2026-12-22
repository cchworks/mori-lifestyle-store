import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES = new Set<EmailOtpType>(["signup", "email", "recovery", "invite", "magiclink", "email_change"]);

const isOtpType = (value: string | null): value is EmailOtpType => value != null && OTP_TYPES.has(value as EmailOtpType);

/** Default landing page per link type, unless the link carries a safe ?next=. */
const defaultNext = (type: EmailOtpType) => (type === "recovery" ? "/reset-password" : "/account?welcome=1");

/**
 * Token-hash landing for the customised email templates
 * (`{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=…`).
 * Works in any browser, unlike the PKCE code flow.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  if (tokenHash && isOtpType(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      const next = safeNextPath(searchParams.get("next"), defaultNext(type));
      return NextResponse.redirect(new URL(next, request.url));
    }
    // An expired recovery link shows its own "request again" state.
    if (type === "recovery") return NextResponse.redirect(new URL("/reset-password", request.url));
  }

  return NextResponse.redirect(new URL("/login?error=link", request.url));
}
