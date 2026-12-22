// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/cart/quote/route";
import { addToCartAction, updateCartItemAction } from "./actions";

// Mock catalogue: p-001-v3 = L bunny NT$ 1,680 (stock 8), p-010-v1 = pen set (stock 3),
// p-006-v1 = rice bowl (stock 0), p-007-v2 = pink pouch (stock 0).

describe("addToCartAction", () => {
  it("allows an in-stock variant", async () => {
    expect(await addToCartAction({ variantId: "p-001-v3", quantity: 2 })).toEqual({
      ok: true,
      data: { variantId: "p-001-v3", quantity: 2, maxQuantity: 8, adjusted: false },
    });
  });

  it("caps at stock, counting what is already in the cart", async () => {
    const r = await addToCartAction({ variantId: "p-010-v1", quantity: 2, currentQuantity: 2 });
    expect(r).toEqual({ ok: true, data: { variantId: "p-010-v1", quantity: 3, maxQuantity: 3, adjusted: true } });
  });

  it("refuses when the limit is already reached", async () => {
    const r = await addToCartAction({ variantId: "p-010-v1", quantity: 1, currentQuantity: 3 });
    expect(r).toMatchObject({ ok: false, error: { code: "LIMIT_REACHED" } });
  });

  it.each([
    ["p-006-v1", "OUT_OF_STOCK"],
    ["p-007-v2", "OUT_OF_STOCK"],
    ["nope-v1", "NOT_FOUND"],
  ])("rejects %s with %s", async (variantId, code) => {
    expect(await addToCartAction({ variantId, quantity: 1 })).toMatchObject({ ok: false, error: { code } });
  });

  it.each([
    { variantId: "p-001-v1", quantity: 0 },
    { variantId: "p-001-v1", quantity: 11 },
    { variantId: "p-001-v1", quantity: 1.5 },
    { variantId: "<script>", quantity: 1 },
    { variantId: "p-001-v1", quantity: "1" },
    null,
  ])("re-validates input on the server: %j", async (input) => {
    expect(await addToCartAction(input)).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });

  it("ignores any price sent by the client", async () => {
    const r = await addToCartAction({ variantId: "p-001-v1", quantity: 1, price: 1 });
    expect(r.ok && r.data).not.toHaveProperty("price");
  });
});

describe("updateCartItemAction", () => {
  it("accepts a quantity within stock", async () => {
    expect(await updateCartItemAction({ variantId: "p-001-v1", quantity: 4 })).toMatchObject({
      ok: true,
      data: { quantity: 4, adjusted: false },
    });
  });

  it("lowers a quantity above stock", async () => {
    expect(await updateCartItemAction({ variantId: "p-010-v1", quantity: 7 })).toMatchObject({
      ok: true,
      data: { quantity: 3, maxQuantity: 3, adjusted: true },
    });
  });

  it("rejects sold-out variants", async () => {
    expect(await updateCartItemAction({ variantId: "p-006-v1", quantity: 1 })).toMatchObject({
      ok: false,
      error: { code: "OUT_OF_STOCK" },
    });
  });
});

describe("POST /api/cart/quote", () => {
  const post = (body: string) =>
    POST(new Request("http://localhost/api/cart/quote", { method: "POST", body, headers: { "Content-Type": "application/json" } }));

  it("prices the cart with server prices and ignores client prices", async () => {
    const res = await post(
      JSON.stringify({
        items: [
          { variantId: "p-001-v3", quantity: 1, price: 1 },
          { variantId: "p-002-v1", quantity: 1, unitPrice: 0 },
        ],
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data).toMatchObject({ subtotal: 1680 + 480, shippingFee: 0, total: 2160, canCheckout: true });
  });

  it("returns 400 for malformed JSON or invalid items", async () => {
    expect((await post("{not json")).status).toBe(400);
    expect((await post(JSON.stringify({ items: [{ variantId: "p-001-v1", quantity: -1 }] }))).status).toBe(400);
    expect((await post(JSON.stringify({ items: Array.from({ length: 31 }, (_, i) => ({ variantId: `x-${i}`, quantity: 1 })) }))).status).toBe(400);
  });
});
