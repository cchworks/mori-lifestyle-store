import { z } from "zod";
import type { CategoryIconKey } from "@/components/illustrations/category-icons";
import { t } from "@/lib/i18n";
import { MEDIA_TINTS } from "../products/schemas";

/** Category form ⇄ Server Action schema (validated twice; admin_save_category checks again). */
const v = t.admin.categories.validation;

export const CATEGORY_ICONS = [
  "stationery", "home", "kitchen", "bath", "scents", "plush", "bags", "seasonal", "notebook", "tape", "storage",
] as const satisfies readonly CategoryIconKey[];

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, { error: v.nameRequired }).max(40, { error: v.nameTooLong }),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: t.admin.products.validation.slugInvalid })
    .max(60, { error: t.admin.products.validation.slugInvalid }),
  nameJp: z.string().trim().max(20, { error: v.nameJpTooLong }),
  description: z.string().trim().max(200, { error: v.descriptionTooLong }),
  icon: z.enum(CATEGORY_ICONS),
  tint: z.enum(MEDIA_TINTS),
  isActive: z.boolean(),
});

export type CategoryFormInput = z.input<typeof categoryFormSchema>;
export type CategoryForm = z.output<typeof categoryFormSchema>;

export function toCategoryPayload(c: CategoryForm) {
  return {
    slug: c.slug,
    name: c.name,
    name_jp: c.nameJp,
    icon_key: c.icon,
    tint: c.tint,
    description: c.description,
    is_active: c.isActive,
  };
}

export const categoryListParamsSchema = z.object({
  q: z.string().trim().max(60).catch(""),
  status: z.enum(["", "active", "inactive"]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type CategoryListParams = z.infer<typeof categoryListParamsSchema>;

export const categoryIdSchema = z.uuid();
export const moveCategorySchema = z.object({ categoryId: z.uuid(), direction: z.enum(["up", "down"]) });
export const setCategoryActiveSchema = z.object({ categoryId: z.uuid(), isActive: z.boolean() });
