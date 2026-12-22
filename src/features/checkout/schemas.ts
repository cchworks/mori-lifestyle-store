import { z } from "zod";
import { t } from "@/lib/i18n";
import { taiwanAddressSchema, taiwanMobileSchema } from "@/lib/taiwan";

/**
 * Checkout input, shared by the forms (RHF) and the server (always re-parsed).
 * None of these carry a price, a total or a discount: `quote_checkout` and
 * `place_order` look every amount up in the database themselves.
 */

/** Mirrors private.parse_items in the orders migration. */
export const MAX_CHECKOUT_LINES = 30;
export const MAX_QTY_PER_LINE = 10;
export const MAX_ADDRESSES = 5;
export const NOTE_MAX = 500;

export const SHIPPING_METHODS = ["home_delivery", "convenience_store"] as const;
export const shippingMethodSchema = z.enum(SHIPPING_METHODS);
export type ShippingMethod = z.infer<typeof shippingMethodSchema>;

export const checkoutItemsSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE) }))
  .min(1)
  .max(MAX_CHECKOUT_LINES);
export type CheckoutItems = z.infer<typeof checkoutItemsSchema>;

/** Case-insensitive input, stored upper-case (coupons.code CHECK). Empty → no coupon. */
export const couponCodeSchema = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .pipe(z.string().regex(/^[A-Z0-9_-]{3,30}$/, { error: t.checkout.coupon.invalidFormat }));

const optionalCoupon = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .pipe(couponCodeSchema.optional());

/** Body of POST /api/checkout/quote. */
export const checkoutQuoteRequestSchema = z.object({
  items: checkoutItemsSchema,
  shippingMethod: shippingMethodSchema,
  couponCode: optionalCoupon,
});
export type CheckoutQuoteRequest = z.input<typeof checkoutQuoteRequestSchema>;

/** New address-book entry (addresses table). */
export const saveAddressSchema = taiwanAddressSchema.extend({
  makeDefault: z.boolean().default(false),
});
export type SaveAddressInput = z.input<typeof saveAddressSchema>;
export type SaveAddress = z.output<typeof saveAddressSchema>;

/** Convenience-store pickup: only the store name is recorded (no logistics integration). */
export const pickupSchema = z.object({
  recipientName: taiwanAddressSchema.shape.recipientName,
  phone: taiwanMobileSchema,
  storeName: z
    .string()
    .trim()
    .min(1, { error: t.checkout.pickup.storeNameRequired })
    .max(40, { error: t.checkout.pickup.storeNameTooLong }),
});
export type PickupInput = z.input<typeof pickupSchema>;
export type Pickup = z.output<typeof pickupSchema>;

export const noteSchema = z
  .string()
  .trim()
  .max(NOTE_MAX, { error: t.checkout.note.tooLong })
  .optional()
  .transform((v) => (v ? v : undefined));

const placeOrderBase = z.object({
  items: checkoutItemsSchema,
  couponCode: optionalCoupon,
  note: noteSchema,
});

export const placeOrderSchema = z.discriminatedUnion("shippingMethod", [
  placeOrderBase.extend({
    shippingMethod: z.literal("home_delivery"),
    addressId: z.uuid({ error: t.checkout.addresses.chooseRequired }),
  }),
  placeOrderBase.extend({
    shippingMethod: z.literal("convenience_store"),
    pickup: pickupSchema,
  }),
]);
export type PlaceOrderInput = z.input<typeof placeOrderSchema>;
export type PlaceOrder = z.output<typeof placeOrderSchema>;

export const orderIdSchema = z.uuid();
