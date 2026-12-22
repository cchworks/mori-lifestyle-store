import { z } from "zod";
import { t } from "@/lib/i18n";

/** Shared email rule (newsletter, sign-up, sign-in, password reset). Lower-cased for consistent lookups. */
export const emailSchema = z
  .string()
  .trim()
  .min(1, { error: t.validation.emailRequired })
  .max(254, { error: t.validation.emailTooLong })
  .pipe(z.email({ error: t.validation.emailInvalid }))
  .transform((v) => v.toLowerCase());

/** Member display name (profiles.display_name CHECK: 1–50 characters after trimming). */
export const displayNameSchema = z
  .string()
  .trim()
  .min(1, { error: t.validation.displayNameRequired })
  .max(50, { error: t.validation.displayNameTooLong });
