import { z } from "zod";
import type { OrderStatus } from "@/features/orders";
import { t } from "@/lib/i18n";

const v = t.admin.orders.validation;

export const ORDER_STATUSES = ["pending_payment", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"] as const satisfies readonly OrderStatus[];

/** List filter: one status, or "to_ship" (paid + processing, the dashboard's 待出貨). */
export const ORDER_FILTERS = ["to_ship", ...ORDER_STATUSES] as const;
export type OrderFilter = (typeof ORDER_FILTERS)[number];

/**
 * Status changes an admin may make (DATABASE_SCHEMA §5.2). Admins never mark an
 * order paid: only the payment flow does. admin_update_order_status checks again.
 */
export const ADMIN_TRANSITIONS: Record<OrderStatus, readonly AdminTarget[]> = {
  pending_payment: ["cancelled"],
  paid: ["processing", "refunded"],
  processing: ["shipped", "refunded"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export const ADMIN_TARGETS = ["processing", "shipped", "delivered", "refunded", "cancelled"] as const;
export type AdminTarget = (typeof ADMIN_TARGETS)[number];

export const nextStatuses = (status: OrderStatus): readonly AdminTarget[] => ADMIN_TRANSITIONS[status];

/** A refund returns stock only if the goods never left (paid / processing). */
export const refundRestocks = (from: OrderStatus) => from === "paid" || from === "processing";

const TRACKING = /^[A-Za-z0-9-]{1,50}$/;

export const trackingNumberSchema = z
  .string()
  .trim()
  .min(1, { error: v.trackingRequired })
  .regex(TRACKING, { error: v.trackingInvalid })
  .transform((s) => s.toUpperCase());

export const updateOrderStatusSchema = z
  .object({
    orderId: z.uuid(),
    status: z.enum(ADMIN_TARGETS),
    note: z.string().trim().max(200, { error: v.noteTooLong }),
    tracking: z.string().trim(),
  })
  .transform((x, ctx) => {
    if (x.status !== "shipped") return { ...x, tracking: null };
    const parsed = trackingNumberSchema.safeParse(x.tracking);
    if (!parsed.success) {
      ctx.addIssue({ code: "custom", path: ["tracking"], message: parsed.error.issues[0]?.message ?? v.trackingInvalid });
      return z.NEVER;
    }
    return { ...x, tracking: parsed.data };
  });
export type UpdateOrderStatusInput = z.input<typeof updateOrderStatusSchema>;
export type UpdateOrderStatus = z.output<typeof updateOrderStatusSchema>;

export const setTrackingSchema = z.object({ orderId: z.uuid(), tracking: trackingNumberSchema });
export type SetTrackingInput = z.input<typeof setTrackingSchema>;
export type SetTracking = z.output<typeof setTrackingSchema>;

export const orderListParamsSchema = z.object({
  q: z.string().trim().max(60).catch(""),
  status: z.union([z.enum(ORDER_FILTERS), z.literal("")]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type OrderListParams = z.infer<typeof orderListParamsSchema>;
