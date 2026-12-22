import { z } from "zod";
import { emailSchema } from "@/lib/validation";

/** Shared by the client form and (Phase 3+) the server action. */
export const newsletterSchema = z.object({
  email: emailSchema,
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;
