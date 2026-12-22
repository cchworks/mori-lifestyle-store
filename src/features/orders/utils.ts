import { z } from "zod";
import type { ProductRow } from "@/features/catalog/types";
import type { OrderStatus, ShippingSnapshot } from "./types";

/** MORI-YYYYMMDD-XXXXXX (place_order). Anything else is rejected before querying. */
export const orderNumberSchema = z.string().regex(/^MORI-\d{8}-[A-Z0-9]{6}$/);

const fallbackArt: ProductRow["art"] = { kind: "plush", tone: "sakura" };

const mediaSchema = z.object({
  tint: z.string(),
  art: z.object({ kind: z.string(), tone: z.string(), accent: z.string().optional(), face: z.boolean().optional() }),
});

/** order_items.media snapshot → ProductMedia props (falls back to a neutral gift box). */
export function toMedia(media: unknown): { tint: ProductRow["tint"]; art: ProductRow["art"] } {
  const parsed = mediaSchema.safeParse(media);
  if (!parsed.success) return { tint: "mochi", art: fallbackArt };
  return { tint: parsed.data.tint as ProductRow["tint"], art: parsed.data.art as ProductRow["art"] };
}

const snapshotSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("home_delivery"),
    recipient_name: z.string(),
    phone: z.string(),
    postal_code: z.string(),
    city: z.string(),
    district: z.string(),
    address_line1: z.string(),
  }),
  z.object({ type: z.literal("convenience_store"), recipient_name: z.string(), phone: z.string(), store_name: z.string() }),
]);

export function toShippingSnapshot(value: unknown): ShippingSnapshot | null {
  const parsed = snapshotSchema.safeParse(value);
  if (!parsed.success) return null;
  const s = parsed.data;
  return s.type === "home_delivery"
    ? { type: s.type, recipientName: s.recipient_name, phone: s.phone, postalCode: s.postal_code, city: s.city, district: s.district, addressLine: s.address_line1 }
    : { type: s.type, recipientName: s.recipient_name, phone: s.phone, storeName: s.store_name };
}

/** Badge tone per status (pastel backgrounds, dark text — never pastel text). */
export const statusTone: Record<OrderStatus, "yuzu" | "matcha" | "sora" | "fuji" | "neutral" | "sakura"> = {
  pending_payment: "yuzu",
  paid: "matcha",
  processing: "sora",
  shipped: "sora",
  delivered: "matcha",
  cancelled: "neutral",
  refunded: "fuji",
};

/** A pending order whose payment window has passed (the DB cancels it on the next touch). */
export function isExpired(order: { status: OrderStatus; expiresAt: string }, now = Date.now()): boolean {
  return order.status === "pending_payment" && new Date(order.expiresAt).getTime() <= now;
}
