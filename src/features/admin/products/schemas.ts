import { z } from "zod";
import type { ArtKind, ArtTone } from "@/components/illustrations/product-art";
import type { MediaTint } from "@/features/catalog/types";
import { t } from "@/lib/i18n";

/**
 * Product form ⇄ Server Action schema (validated twice). Numeric inputs arrive
 * as strings from the form and are parsed here. Never a computed total: prices
 * are per-variant list prices that the admin sets, written by admin_save_product.
 */
const v = t.admin.products.validation;

export const PRODUCT_STATUSES = ["draft", "active", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export const productStatusSchema = z.enum(PRODUCT_STATUSES);

export const MEDIA_TINTS = ["sakura", "matcha", "sora", "yuzu", "fuji", "momo", "mochi"] as const satisfies readonly MediaTint[];
export const ART_TONES = ["sakura", "matcha", "sora", "yuzu", "fuji", "momo"] as const satisfies readonly ArtTone[];
export const ART_KINDS = [
  "mug", "notebook", "candle", "plush", "pouch", "planter", "bowl", "towel",
  "tote", "pencils", "diffuser", "washi", "stickers", "pen", "storage",
] as const satisfies readonly ArtKind[];

export const MAX_VARIANTS = 20;
export const MAX_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" } as const;

const intString = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, { error: message })
    .transform(Number)
    .pipe(z.number().int().min(min, { error: message }).max(max, { error: message }));

const optionalIntString = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .transform((s) => (s === "" ? null : s))
    .pipe(intString(min, max, message).nullable());

export const variantFormSchema = z.object({
  /** Existing variant id, or "" for a new one */
  id: z.union([z.uuid(), z.literal("")]),
  name: z.string().trim().min(1, { error: v.variantNameRequired }).max(60, { error: v.variantNameRequired }),
  sku: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9-]{3,40}$/, { error: v.skuInvalid })),
  price: intString(1, 1_000_000, v.priceInvalid),
  compareAtPrice: optionalIntString(1, 1_000_000, v.compareInvalid),
  stock: intString(0, 99_999, v.stockInvalid),
  isDefault: z.boolean(),
  isActive: z.boolean(),
});

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, { error: v.nameRequired }).max(120, { error: v.nameTooLong }),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: v.slugInvalid })
      .max(80, { error: v.slugInvalid }),
    categoryId: z.uuid({ error: v.categoryRequired }),
    status: productStatusSchema,
    shortDescription: z.string().trim().max(200, { error: v.shortTooLong }),
    description: z.string().trim().max(2000, { error: v.descriptionTooLong }),
    /** One feature per line */
    featuresText: z
      .string()
      .transform((s) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))
      .pipe(z.array(z.string().max(60)).max(8, { error: v.tooManyFeatures })),
    specs: z
      .array(z.object({ label: z.string().trim().min(1).max(30), value: z.string().trim().min(1).max(60) }), { error: v.specInvalid })
      .max(12),
    optionName: z.string().trim().max(20),
    tagNew: z.boolean(),
    tagBestseller: z.boolean(),
    featuredRank: optionalIntString(1, 99, v.featuredInvalid),
    tint: z.enum(MEDIA_TINTS),
    artKind: z.enum(ART_KINDS),
    artTone: z.enum(ART_TONES),
    variants: z.array(variantFormSchema).min(1, { error: v.variantsRequired }).max(MAX_VARIANTS, { error: v.variantsTooMany }),
  })
  .superRefine((p, ctx) => {
    const defaults = p.variants.filter((x) => x.isDefault);
    if (defaults.length !== 1 || !defaults[0]?.isActive) {
      ctx.addIssue({ code: "custom", path: ["variants"], message: v.defaultRequired });
    }
    const seen = new Set<string>();
    p.variants.forEach((x, i) => {
      if (seen.has(x.sku)) ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: v.skuDuplicate });
      seen.add(x.sku);
      if (x.compareAtPrice != null && x.compareAtPrice <= x.price) {
        ctx.addIssue({ code: "custom", path: ["variants", i, "compareAtPrice"], message: v.compareInvalid });
      }
    });
  });

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductForm = z.output<typeof productFormSchema>;

/** Arguments of admin_save_product (snake_case, as the SQL function reads them). */
export function toSavePayload(p: ProductForm) {
  return {
    p_product: {
      category_id: p.categoryId,
      slug: p.slug,
      name: p.name,
      short_description: p.shortDescription,
      description: p.description,
      status: p.status,
      tags: [...(p.tagNew ? ["new"] : []), ...(p.tagBestseller ? ["bestseller"] : [])],
      option_name: p.optionName,
      tint: p.tint,
      art: { kind: p.artKind, tone: p.artTone },
      features: p.featuresText,
      specs: p.specs,
      featured_rank: p.featuredRank,
    },
    p_variants: p.variants.map((x) => ({
      ...(x.id ? { id: x.id } : {}),
      sku: x.sku,
      name: x.name,
      price: x.price,
      compare_at_price: x.compareAtPrice,
      // existing variants keep their stock (admin_adjust_inventory changes it); only new ones send one
      ...(x.id ? {} : { stock_quantity: x.stock }),
      is_default: x.isDefault,
      is_active: x.isActive,
    })),
  };
}

export const productIdSchema = z.uuid();

export const listParamsSchema = z.object({
  q: z.string().trim().max(60).catch(""),
  status: z.union([productStatusSchema, z.literal("")]).catch(""),
  category: z.union([z.uuid(), z.literal("")]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type ProductListParams = z.infer<typeof listParamsSchema>;

/** `{productId}/{uuid}.{ext}` — the folder must be the product's own (also a DB CHECK). */
export const storagePathSchema = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/);

export const altTextSchema = z.string().trim().min(1, { error: v.altRequired }).max(120, { error: v.altTooLong });

export const addImageSchema = z
  .object({
    productId: productIdSchema,
    storagePath: storagePathSchema,
    alt: altTextSchema,
    width: z.number().int().positive().max(20_000).nullable(),
    height: z.number().int().positive().max(20_000).nullable(),
  })
  .refine((x) => x.storagePath.startsWith(`${x.productId}/`), { path: ["storagePath"] });

export const reorderImagesSchema = z.object({ productId: productIdSchema, imageIds: z.array(z.uuid()).min(1).max(MAX_IMAGES) });
export const updateAltSchema = z.object({ imageId: z.uuid(), alt: altTextSchema });
