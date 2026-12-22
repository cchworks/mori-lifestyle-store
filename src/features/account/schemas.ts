import { z } from "zod";
import { t } from "@/lib/i18n";
import { displayNameSchema } from "@/lib/validation";

/** Optional Taiwan mobile: empty → null, otherwise normalised to 09xxxxxxxx (same rule as src/lib/taiwan.ts and the DB CHECK). */
const optionalMobileSchema = z
  .string()
  .max(20, { error: t.validation.phoneInvalid })
  .transform((v) => v.trim().replace(/[\s-]/g, ""))
  .refine((v) => v === "" || /^09\d{8}$/.test(v), { error: t.validation.phoneInvalid })
  .transform((v) => (v === "" ? null : v));

/** Only these fields are editable — matches the column grants on public.profiles. */
export const profileUpdateSchema = z.object({
  displayName: displayNameSchema,
  phone: optionalMobileSchema,
});

export type ProfileUpdateInput = z.input<typeof profileUpdateSchema>;
export type ProfileUpdate = z.output<typeof profileUpdateSchema>;
