import { describe, expect, it } from "vitest";
import type { PurchasableVariant } from "@/features/catalog/inventory";
import { mergeCartItems, quoteCart, shippingFeeFor } from "./quote";

const variant = (id: string, price: number, stock: number, extra: Partial<PurchasableVariant> = {}): PurchasableVariant => ({
  variantId: id,
  productId: `p-${id}`,
  slug: `slug-${id}`,
  productName: `商品 ${id}`,
  price,
  stock,
  tint: "sakura",
  art: { kind: "mug", tone: "sakura" },
  ...extra,
});

const catalog = new Map([
  ["a", variant("a", 480, 20, { compareAtPrice: 600 })],
  ["b", variant("b", 320, 3)],
  ["c", variant("c", 420, 0)],
]);

describe("shippingFeeFor", () => {
  it.each([
    [0, 0],
    [1199, 80],
    [1200, 0],
    [5000, 0],
  ])("subtotal %i → fee %i", (subtotal, fee) => {
    expect(shippingFeeFor(subtotal)).toBe(fee);
  });
});

describe("mergeCartItems", () => {
  it("sums duplicates and keeps first-seen order", () => {
    expect(
      mergeCartItems([
        { variantId: "b", quantity: 1 },
        { variantId: "a", quantity: 2 },
        { variantId: "b", quantity: 2 },
      ]),
    ).toEqual([
      { variantId: "b", quantity: 3 },
      { variantId: "a", quantity: 2 },
    ]);
  });
});

describe("quoteCart", () => {
  it("prices lines from server data and adds shipping below the threshold", () => {
    const q = quoteCart([{ variantId: "a", quantity: 2 }], catalog);
    expect(q.lines[0]).toMatchObject({ status: "ok", quantity: 2, unitPrice: 480, compareAtPrice: 600, lineTotal: 960 });
    expect(q).toMatchObject({ itemCount: 2, subtotal: 960, shippingFee: 80, total: 1040, canCheckout: true });
  });

  it("gives free shipping at NT$ 1,200", () => {
    const q = quoteCart([{ variantId: "a", quantity: 3 }], catalog);
    expect(q).toMatchObject({ subtotal: 1440, shippingFee: 0, total: 1440 });
  });

  it("clamps to stock and to the per-item limit of 10", () => {
    const q = quoteCart(
      [
        { variantId: "b", quantity: 5 },
        { variantId: "a", quantity: 99 },
      ],
      catalog,
    );
    expect(q.lines[0]).toMatchObject({ status: "adjusted", requestedQuantity: 5, quantity: 3, maxQuantity: 3 });
    expect(q.lines[1]).toMatchObject({ status: "adjusted", quantity: 10, maxQuantity: 10, lineTotal: 4800 });
    expect(q.canCheckout).toBe(true);
  });

  it("charges nothing for sold-out or unknown variants and blocks checkout", () => {
    const q = quoteCart(
      [
        { variantId: "a", quantity: 1 },
        { variantId: "c", quantity: 2 },
        { variantId: "zzz", quantity: 1 },
      ],
      catalog,
    );
    expect(q.lines.map((l) => l.status)).toEqual(["ok", "out_of_stock", "unavailable"]);
    expect(q.lines[1]).toMatchObject({ quantity: 0, lineTotal: 0 });
    expect(q.lines[2].product).toBeNull();
    expect(q).toMatchObject({ itemCount: 1, subtotal: 480, total: 560, canCheckout: false });
  });

  it("returns an empty, non-checkoutable quote for an empty cart", () => {
    expect(quoteCart([], catalog)).toMatchObject({ lines: [], subtotal: 0, shippingFee: 0, total: 0, canCheckout: false });
  });
});
