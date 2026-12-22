import { describe, expect, it } from "vitest";
import { adjustStockSchema, historyParamsSchema, inventoryListParamsSchema, previewStock } from "./schemas";

const V = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

describe("adjustStockSchema", () => {
  it("parses the quantity", () => {
    expect(adjustStockSchema.parse({ variantId: V, reason: "restock", quantity: " 12 ", note: " 到貨 " })).toEqual({ variantId: V, reason: "restock", quantity: 12, note: "到貨" });
  });

  it.each([
    ["restock", "0"],
    ["damaged", "0"],
    ["restock", "100000"],
    ["restock", "-1"],
    ["restock", "1.5"],
    ["manual_correction", ""],
    ["manual_correction", "abc"],
  ] as const)("rejects %s of %j", (reason, quantity) => {
    const r = adjustStockSchema.safeParse({ variantId: V, reason, quantity, note: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["quantity"]);
  });

  it("allows a stock count of zero", () => {
    expect(adjustStockSchema.safeParse({ variantId: V, reason: "manual_correction", quantity: "0", note: "" }).success).toBe(true);
  });

  it("does not let admins pick order reasons", () => {
    expect(adjustStockSchema.safeParse({ variantId: V, reason: "order_placed", quantity: "1", note: "" }).success).toBe(false);
  });
});

describe("previewStock", () => {
  it("matches admin_adjust_inventory", () => {
    expect(previewStock(5, "restock", 3)).toBe(8);
    expect(previewStock(5, "damaged", 3)).toBe(2);
    expect(previewStock(5, "manual_correction", 3)).toBe(3);
  });
});

describe("list params", () => {
  it("fall back to defaults", () => {
    expect(inventoryListParamsSchema.parse({ level: "empty", status: "x", page: "-1" })).toEqual({ q: "", level: "", status: "", page: 1 });
    expect(historyParamsSchema.parse({ reason: "stolen", variant: "1" })).toEqual({ q: "", reason: "", variant: "", page: 1 });
    expect(historyParamsSchema.parse({ reason: "order_placed", variant: V })).toMatchObject({ reason: "order_placed", variant: V });
  });
});
