import { t } from "@/lib/i18n";

export type AuthErrorCode =
  | "INVALID_INPUT"
  | "INVALID_CREDENTIALS"
  | "EMAIL_NOT_CONFIRMED"
  | "WEAK_PASSWORD"
  | "SAME_PASSWORD"
  | "RATE_LIMITED"
  | "SESSION_EXPIRED"
  | "SIGNUP_DISABLED"
  | "UNKNOWN";

/** The parts of Supabase's `AuthError` we rely on (codes: supabase.com/docs/guides/auth/debugging/error-codes). */
export interface AuthErrorLike {
  code?: string;
  status?: number;
}

const byCode: Record<string, AuthErrorCode> = {
  invalid_credentials: "INVALID_CREDENTIALS",
  email_not_confirmed: "EMAIL_NOT_CONFIRMED",
  weak_password: "WEAK_PASSWORD",
  same_password: "SAME_PASSWORD",
  over_request_rate_limit: "RATE_LIMITED",
  over_email_send_rate_limit: "RATE_LIMITED",
  over_sms_send_rate_limit: "RATE_LIMITED",
  session_not_found: "SESSION_EXPIRED",
  session_expired: "SESSION_EXPIRED",
  refresh_token_not_found: "SESSION_EXPIRED",
  reauthentication_needed: "SESSION_EXPIRED",
  signup_disabled: "SIGNUP_DISABLED",
  email_provider_disabled: "SIGNUP_DISABLED",
};

export const authErrorMessages: Record<AuthErrorCode, string> = {
  INVALID_INPUT: t.auth.errors.invalidInput,
  INVALID_CREDENTIALS: t.auth.errors.invalidCredentials,
  EMAIL_NOT_CONFIRMED: t.auth.errors.emailNotConfirmed,
  WEAK_PASSWORD: t.auth.errors.weakPassword,
  SAME_PASSWORD: t.auth.errors.samePassword,
  RATE_LIMITED: t.auth.errors.rateLimited,
  SESSION_EXPIRED: t.auth.errors.sessionExpired,
  SIGNUP_DISABLED: t.auth.errors.signupDisabled,
  UNKNOWN: t.auth.errors.unknown,
};

export function toAuthErrorCode(error: AuthErrorLike): AuthErrorCode {
  if (error.code && error.code in byCode) return byCode[error.code] ?? "UNKNOWN";
  if (error.status === 429) return "RATE_LIMITED";
  return "UNKNOWN";
}
