"use server";

import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { checkoutErrorMessage, fromDbError, type CheckoutErrorCode } from "./errors";
import { ADDRESS_COLUMNS, toSavedAddress } from "./queries";
import { placeOrderSchema, saveAddressSchema } from "./schemas";
import type { PlacedOrder, SavedAddress } from "./types";

const fieldErrorsOf = (error: z.ZodError) => z.flattenError(error).fieldErrors as Record<string, string[]>;

/** Adds an entry to the caller's address book (max 5, enforced by a DB trigger). */
export async function saveAddressAction(input: unknown): Promise<ActionResult<SavedAddress, CheckoutErrorCode>> {
  const parsed = saveAddressSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", checkoutErrorMessage("INVALID_INPUT"), fieldErrorsOf(parsed.error));

  const user = await getCurrentUser();
  if (!user) return fail("SESSION_EXPIRED", checkoutErrorMessage("SESSION_EXPIRED"));

  const supabase = await createClient();
  const a = parsed.data;
  // Insert first, as a non-default entry: if the insert fails (5-address limit,
  // validation) the member's current default address is left untouched.
  const { data, error } = await supabase
    .from("addresses")
    .insert({
      user_id: user.id,
      recipient_name: a.recipientName,
      phone: a.phone,
      postal_code: a.postalCode,
      city: a.city,
      district: a.district,
      address_line1: a.addressLine,
      is_default: false,
    })
    .select(ADDRESS_COLUMNS)
    .single();
  if (error) {
    const mapped = fromDbError("insert address", error);
    return fail(mapped.code, mapped.message);
  }
  if (!a.makeDefault) return ok(toSavedAddress(data));

  // One default per member (partial unique index): clear the old one, then promote the new row.
  // If either step fails the address is still saved, just not marked as default.
  const cleared = await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);
  if (cleared.error) {
    console.error("[checkout] clear default address", cleared.error.code, cleared.error.message);
    return ok(toSavedAddress(data));
  }
  const promoted = await supabase.from("addresses").update({ is_default: true }).eq("id", data.id).select(ADDRESS_COLUMNS).single();
  if (promoted.error) {
    console.error("[checkout] set default address", promoted.error.code, promoted.error.message);
    return ok(toSavedAddress(data));
  }
  return ok(toSavedAddress(promoted.data));
}

/**
 * Creates the order. Only ids, quantities, the shipping choice, a coupon code
 * and a note go to `place_order`; it locks the variants, re-prices everything,
 * applies the coupon, decrements stock and writes the order in one transaction.
 */
export async function placeOrderAction(input: unknown): Promise<ActionResult<PlacedOrder, CheckoutErrorCode>> {
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", checkoutErrorMessage("INVALID_INPUT"), fieldErrorsOf(parsed.error));

  const user = await getCurrentUser();
  if (!user) return fail("SESSION_EXPIRED", checkoutErrorMessage("SESSION_EXPIRED"));

  const order = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("place_order", {
    p_items: order.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    p_shipping_method: order.shippingMethod,
    ...(order.shippingMethod === "home_delivery"
      ? { p_address_id: order.addressId }
      : { p_pickup: { recipient_name: order.pickup.recipientName, phone: order.pickup.phone, store_name: order.pickup.storeName } }),
    ...(order.couponCode ? { p_coupon_code: order.couponCode } : {}),
    ...(order.note ? { p_note: order.note } : {}),
  });
  if (error) {
    const mapped = fromDbError("place_order", error);
    return fail(mapped.code, mapped.message);
  }

  const placed = z.object({ order_id: z.uuid(), order_number: z.string(), total: z.number().int() }).safeParse(data);
  if (!placed.success) {
    console.error("[checkout] unexpected place_order shape");
    return fail("UNKNOWN", checkoutErrorMessage("UNKNOWN"));
  }
  return ok({ orderId: placed.data.order_id, orderNumber: placed.data.order_number, total: placed.data.total });
}
