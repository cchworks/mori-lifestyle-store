import { z } from "zod";
import { t } from "@/lib/i18n";
import { displayNameSchema, emailSchema } from "@/lib/validation";

/**
 * Shared by the RHF forms and the Server Actions (validate twice).
 * Must match Supabase Auth → Password requirements: min 8, letters and digits.
 * 72 is bcrypt's input limit — longer passwords would be silently truncated.
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export const passwordSchema = z
  .string()
  .min(1, { error: t.validation.passwordRequired })
  .min(PASSWORD_MIN, { error: t.validation.passwordTooShort })
  .max(PASSWORD_MAX, { error: t.validation.passwordTooLong })
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), { error: t.validation.passwordWeak });

/** Accepted as-is from the client but only used after `safeNextPath()`. */
const nextSchema = z.string().max(512).optional();

export const signInSchema = z.object({
  email: emailSchema,
  // Sign-in only checks presence: old passwords may predate the current rules.
  password: z.string().min(1, { error: t.validation.passwordRequired }).max(PASSWORD_MAX * 4),
  next: nextSchema,
});

export const signUpSchema = z
  .object({
    displayName: displayNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    next: nextSchema,
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    error: t.validation.passwordMismatch,
  });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    error: t.validation.passwordMismatch,
  });

export type SignInInput = z.input<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
