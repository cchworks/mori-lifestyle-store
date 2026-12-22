import { describe, expect, it } from "vitest";
import { ORDER_STATUSES, nextStatuses, orderListParamsSchema, refundRestocks, setTrackingSchema, updateOrderStatusSchema } from "./schemas";

const ID = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

describe("admin order transitions (DATABASE_SCHEMA §5.2)", () => {
  it("offers only the legal next steps", () => {
    expect(nextStatuses("pending_payment")).toEqual(["cancelled"]);
    expect(nextStatuses("paid")).toEqual(["processing", "refunded"]);
    expect(nextStatuses("processing")).toEqual(["shipped", "refunded"]);
    expect(nextStatuses("shipped")).toEqual(["delivered"]);
    expect(nextStatuses("delivered")).toEqual(["refunded"]);
    expect(nextStatuses("cancelled")).toEqual([]);
    expect(nextStatuses("refunded")).toEqual([]);
  });

  it("never lets an admin mark an order paid", () => {
    for (const s of ORDER_STATUSES) expect(nextStatuses(s)).not.toContain("paid");
  });

  it("returns stock on refund only before shipping", () => {
    expect(refundRestocks("paid")).toBe(true);
    expect(refundRestocks("processing")).toBe(true);
    expect(refundRestocks("delivered")).toBe(false);
  });
});

describe("updateOrderStatusSchema", () => {
  it("requires a tracking number to ship, and upper-cases it", () => {
    const r = updateOrderStatusSchema.safeParse({ orderId: ID, status: "shipped", note: "", tracking: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["tracking"]);
    expect(updateOrderStatusSchema.parse({ orderId: ID, status: "shipped", note: "", tracking: " tw-123 " }).tracking).toBe("TW-123");
  });

  it("rejects odd tracking characters and long notes", () => {
    expect(updateOrderStatusSchema.safeParse({ orderId: ID, status: "shipped", note: "", tracking: "TW 12" }).success).toBe(false);
    expect(updateOrderStatusSchema.safeParse({ orderId: ID, status: "shipped", note: "", tracking: "A".repeat(51) }).success).toBe(false);
    expect(updateOrderStatusSchema.safeParse({ orderId: ID, status: "processing", note: "x".repeat(201), tracking: "" }).success).toBe(false);
  });

  it("drops the tracking number for other moves and refuses paid", () => {
    expect(updateOrderStatusSchema.parse({ orderId: ID, status: "processing", note: " ok ", tracking: "TW1" })).toEqual({ orderId: ID, status: "processing", note: "ok", tracking: null });
    expect(updateOrderStatusSchema.safeParse({ orderId: ID, status: "paid", note: "", tracking: "" }).success).toBe(false);
  });
});

describe("setTrackingSchema", () => {
  it("validates like the ship form", () => {
    expect(setTrackingSchema.parse({ orderId: ID, tracking: "abc-9" })).toEqual({ orderId: ID, tracking: "ABC-9" });
    expect(setTrackingSchema.safeParse({ orderId: ID, tracking: " " }).success).toBe(false);
  });
});

describe("orderListParamsSchema", () => {
  it("falls back to defaults instead of throwing", () => {
    expect(orderListParamsSchema.parse({ q: "x".repeat(80), status: "lost", page: "0" })).toEqual({ q: "", status: "", page: 1 });
    expect(orderListParamsSchema.parse({ q: " MORI ", status: "to_ship", page: "3" })).toEqual({ q: "MORI", status: "to_ship", page: 3 });
  });
});
