import { z } from "zod";
import { fromTaipeiInputValue } from "@/lib/format";
import { t } from "@/lib/i18n";

const v = t.admin.coupons.validation;

export const DISCOUNT_TYPES = ["percentage", "fixed_amount"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

/** "" → null, otherwise a whole number in range. */
const optionalInt = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .transform((s, ctx) => {
      if (s === "") return null;
      const n = /^\d{1,7}$/.test(s) ? Number(s) : Number.NaN;
      if (!(n >= min && n <= max)) {
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return n;
    });

const requiredInt = (min: number, max: number, message: string) =>
  optionalInt(min, max, message).refine((n) => n !== null, { error: message }).transform((n) => n as number);

/** <input type="datetime-local"> value, read as Taipei time. */
const taipeiTime = z
  .string()
  .trim()
  .transform((s, ctx) => {
    if (s === "") return null;
    const iso = fromTaipeiInputValue(s);
    if (!iso) {
      ctx.addIssue({ code: "custom", message: v.dateInvalid });
      return z.NEVER;
    }
    return iso;
  });

/**
 * Coupon form. Amounts are whole NT$ (TWD has no minor unit in use).
 * admin_save_coupon checks the same rules again.
 */
export const couponFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .transform((s) => s.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9_-]{3,30}$/, { error: v.codeInvalid })),
    description: z.string().trim().max(200, { error: v.descriptionTooLong }),
    discountType: z.enum(DISCOUNT_TYPES),
    discountValue: requiredInt(1, 1_000_000, v.valueInvalid),
    maxDiscount: optionalInt(1, 1_000_000, v.limitInvalid),
    minSubtotal: optionalInt(0, 1_000_000, v.amountInvalid),
    usageLimit: optionalInt(1, 1_000_000, v.limitInvalid),
    perUserLimit: requiredInt(1, 100, v.perUserInvalid),
    startsAt: taipeiTime,
    endsAt: taipeiTime,
    isActive: z.boolean(),
  })
  .superRefine((c, ctx) => {
    if (c.discountType === "percentage" && c.discountValue > 100) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: v.percentInvalid });
    }
    if (c.startsAt && c.endsAt && Date.parse(c.endsAt) <= Date.parse(c.startsAt)) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: v.endBeforeStart });
    }
  });
export type CouponFormInput = z.input<typeof couponFormSchema>;
export type CouponForm = z.output<typeof couponFormSchema>;

/** Arguments of admin_save_coupon (snake_case, as the SQL function reads them). */
export function toCouponPayload(c: CouponForm) {
  return {
    code: c.code,
    description: c.description,
    discount_type: c.discountType,
    discount_value: c.discountValue,
    max_discount_amount: c.discountType === "percentage" ? c.maxDiscount : null,
    min_subtotal: c.minSubtotal ?? 0,
    usage_limit: c.usageLimit,
    per_user_limit: c.perUserLimit,
    starts_at: c.startsAt,
    ends_at: c.endsAt,
    is_active: c.isActive,
  };
}

export const couponIdSchema = z.uuid();
export const setCouponActiveSchema = z.object({ couponId: z.uuid(), isActive: z.boolean() });

export const COUPON_FILTERS = ["active", "scheduled", "ended", "inactive"] as const;
export const couponListParamsSchema = z.object({
  q: z.string().trim().max(60).catch(""),
  status: z.union([z.enum(COUPON_FILTERS), z.literal("")]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type CouponListParams = z.infer<typeof couponListParamsSchema>;

export type CouponState = "active" | "scheduled" | "expired" | "usedUp" | "inactive";

/** What a member would experience right now (mirrors private.evaluate_coupon). */
export function couponState(
  c: { isActive: boolean; startsAt: string | null; endsAt: string | null; usageLimit: number | null; usageCount: number },
  now: number,
): CouponState {
  if (!c.isActive) return "inactive";
  if (c.endsAt && Date.parse(c.endsAt) < now) return "expired";
  if (c.usageLimit !== null && c.usageCount >= c.usageLimit) return "usedUp";
  if (c.startsAt && Date.parse(c.startsAt) > now) return "scheduled";
  return "active";
}
