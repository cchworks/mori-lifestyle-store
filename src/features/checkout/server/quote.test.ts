// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));

const { getCheckoutQuote } = await import("./quote");

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const media = { tint: "sakura", art: { kind: "mug", tone: "sakura" } };
const line = (id: string, over: object = {}) => ({
  variant_id: id,
  product_id: "p",
  product_slug: "mug",
  product_name: "櫻花馬克杯",
  variant_name: null,
  media,
  quantity: 1,
  unit_price: 680,
  compare_at_price: null,
  stock: 5,
  status: "ok",
  line_total: 680,
  ...over,
});
const rpcQuote = (over: object = {}) => ({
  lines: [line(A), line(B, { product_name: "抹茶碗", quantity: 2, line_total: 1360 })],
  subtotal: 2040,
  discount_total: 200,
  shipping_fee: 0,
  total: 1840,
  free_shipping_threshold: 1200,
  coupon: { code: "WELCOME10", applied: true, error: null, min_subtotal: null },
  can_place: true,
  ...over,
});

beforeEach(() => rpc.mockReset());

describe("getCheckoutQuote", () => {
  it("sends only ids, quantities, method and coupon to quote_checkout", async () => {
    rpc.mockResolvedValue({ data: rpcQuote(), error: null });
    await getCheckoutQuote({ items: [{ variantId: B, quantity: 2, price: 1 }], shippingMethod: "home_delivery", couponCode: "welcome10" });
    expect(rpc).toHaveBeenCalledWith("quote_checkout", {
      p_items: [{ variant_id: B, quantity: 2 }],
      p_shipping_method: "home_delivery",
      p_coupon_code: "WELCOME10",
    });
  });

  it("keeps the shopper's cart order and maps amounts from the database", async () => {
    rpc.mockResolvedValue({ data: rpcQuote(), error: null });
    const r = await getCheckoutQuote({
      items: [
        { variantId: B, quantity: 2 },
        { variantId: A, quantity: 1 },
      ],
      shippingMethod: "home_delivery",
    });
    expect(r.ok && r.data.lines.map((l) => l.variantId)).toEqual([B, A]);
    expect(r.ok && r.data).toMatchObject({ subtotal: 2040, discountTotal: 200, shippingFee: 0, total: 1840, canPlace: true, coupon: { applied: true, message: null } });
  });

  it("explains a rejected coupon in zh-TW", async () => {
    rpc.mockResolvedValue({
      data: rpcQuote({ discount_total: 0, total: 2040, coupon: { code: "SAKURA200", applied: false, error: "MORI_COUPON_MIN_SUBTOTAL", min_subtotal: 1500 }, can_place: false }),
      error: null,
    });
    const r = await getCheckoutQuote({ items: [{ variantId: A, quantity: 1 }], shippingMethod: "home_delivery", couponCode: "SAKURA200" });
    expect(r.ok && r.data.coupon).toEqual({ code: "SAKURA200", applied: false, message: "商品小計滿 NT$ 1,500 才能使用這個優惠碼。" });
  });

  it("rejects invalid input without calling the database", async () => {
    const r = await getCheckoutQuote({ items: [{ variantId: "p-001-v1", quantity: 1 }], shippingMethod: "home_delivery" });
    expect(r).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("maps MORI_UNAUTHENTICATED to SESSION_EXPIRED", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_UNAUTHENTICATED" } });
    const r = await getCheckoutQuote({ items: [{ variantId: A, quantity: 1 }], shippingMethod: "home_delivery" });
    expect(r).toMatchObject({ ok: false, error: { code: "SESSION_EXPIRED" } });
  });

  it("refuses a response of an unexpected shape", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: { total: "free" }, error: null });
    const r = await getCheckoutQuote({ items: [{ variantId: A, quantity: 1 }], shippingMethod: "home_delivery" });
    expect(r).toMatchObject({ ok: false, error: { code: "UNKNOWN" } });
  });
});
