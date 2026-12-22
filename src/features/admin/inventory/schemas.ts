import { z } from "zod";
import { t } from "@/lib/i18n";
import { productStatusSchema } from "../products/schemas";

const v = t.admin.inventory.validation;

/** Reasons an admin can pick; the order_* reasons are written only by the order functions. */
export const ADJUST_REASONS = ["restock", "damaged", "manual_correction"] as const;
export type AdjustReason = (typeof ADJUST_REASONS)[number];

export const INVENTORY_REASONS = [...ADJUST_REASONS, "order_placed", "order_cancelled", "order_refunded"] as const;
export type InventoryReason = (typeof INVENTORY_REASONS)[number];

/**
 * restock / damaged: how many units come in or go out (1–99,999).
 * manual_correction: the counted stock (0–99,999). admin_adjust_inventory checks again.
 */
export const adjustStockSchema = z
  .object({
    variantId: z.uuid(),
    reason: z.enum(ADJUST_REASONS),
    quantity: z.string().trim(),
    note: z.string().trim().max(200, { error: v.noteTooLong }),
  })
  .transform((x, ctx) => {
    const n = /^\d{1,5}$/.test(x.quantity) ? Number(x.quantity) : Number.NaN;
    const min = x.reason === "manual_correction" ? 0 : 1;
    if (!(n >= min && n <= 99_999)) {
      ctx.addIssue({ code: "custom", path: ["quantity"], message: x.reason === "manual_correction" ? v.countInvalid : v.quantityInvalid });
      return z.NEVER;
    }
    return { ...x, quantity: n };
  });
export type AdjustStockInput = z.input<typeof adjustStockSchema>;
export type AdjustStock = z.output<typeof adjustStockSchema>;

/** Stock after the adjustment, for the live preview (the database computes the real value). */
export function previewStock(current: number, reason: AdjustReason, quantity: number): number {
  if (reason === "restock") return current + quantity;
  if (reason === "damaged") return current - quantity;
  return quantity;
}

export const LOW_STOCK = 5;

export const inventoryListParamsSchema = z.object({
  q: z.string().trim().max(60).catch(""),
  level: z.enum(["", "low", "out"]).catch(""),
  status: z.union([productStatusSchema, z.literal("")]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type InventoryListParams = z.infer<typeof inventoryListParamsSchema>;

export const historyParamsSchema = z.object({
  q: z.string().trim().max(60).catch(""),
  reason: z.union([z.enum(INVENTORY_REASONS), z.literal("")]).catch(""),
  variant: z.union([z.uuid(), z.literal("")]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type HistoryParams = z.infer<typeof historyParamsSchema>;
