// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const currentUser = vi.hoisted(() => ({ value: { id: "user-a", email: "a@example.com" } as { id: string; email: string } | null }));
const from = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc, from }) }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => currentUser.value, requireUser: async () => currentUser.value }));

const { placeOrderAction, saveAddressAction } = await import("./actions");

const V1 = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
const ADDR = "0b7e3c4d-1a2b-4c3d-9e8f-112233445566";
const ORDER = "11111111-2222-4333-8444-555555555555";

beforeEach(() => {
  rpc.mockReset();
  from.mockReset();
  currentUser.value = { id: "user-a", email: "a@example.com" };
});

describe("placeOrderAction", () => {
  it("passes no amounts to place_order — only ids, quantities and choices", async () => {
    rpc.mockResolvedValue({ data: { order_id: ORDER, order_number: "MORI-20261222-ABC123", total: 1782 }, error: null });
    const r = await placeOrderAction({
      shippingMethod: "home_delivery",
      addressId: ADDR,
      items: [{ variantId: V1, quantity: 2, unitPrice: 1 }],
      couponCode: "welcome10",
      total: 1,
    });
    expect(r).toEqual({ ok: true, data: { orderId: ORDER, orderNumber: "MORI-20261222-ABC123", total: 1782 } });
    expect(rpc).toHaveBeenCalledWith("place_order", {
      p_items: [{ variant_id: V1, quantity: 2 }],
      p_shipping_method: "home_delivery",
      p_address_id: ADDR,
      p_coupon_code: "WELCOME10",
    });
  });

  it("sends the pickup snapshot for convenience-store orders", async () => {
    rpc.mockResolvedValue({ data: { order_id: ORDER, order_number: "MORI-20261222-ABC123", total: 210 }, error: null });
    await placeOrderAction({
      shippingMethod: "convenience_store",
      pickup: { recipientName: "花子", phone: "0912-345-678", storeName: "森林門市" },
      items: [{ variantId: V1, quantity: 1 }],
      note: "送禮用",
    });
    expect(rpc).toHaveBeenCalledWith("place_order", {
      p_items: [{ variant_id: V1, quantity: 1 }],
      p_shipping_method: "convenience_store",
      p_pickup: { recipient_name: "花子", phone: "0912345678", store_name: "森林門市" },
      p_note: "送禮用",
    });
  });

  it("maps out-of-stock from the database", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_OUT_OF_STOCK", details: V1 } });
    const r = await placeOrderAction({ shippingMethod: "home_delivery", addressId: ADDR, items: [{ variantId: V1, quantity: 1 }] });
    expect(r).toEqual({ ok: false, error: { code: "OUT_OF_STOCK", message: "有商品剛剛被買走了，請回購物車確認數量。" } });
  });

  it("requires a session", async () => {
    currentUser.value = null;
    const r = await placeOrderAction({ shippingMethod: "home_delivery", addressId: ADDR, items: [{ variantId: V1, quantity: 1 }] });
    expect(r).toMatchObject({ ok: false, error: { code: "SESSION_EXPIRED" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    const r = await placeOrderAction({ shippingMethod: "convenience_store", pickup: { recipientName: "", phone: "123", storeName: "" }, items: [] });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error.code).toBe("INVALID_INPUT");
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("saveAddressAction", () => {
  function chain(result: unknown) {
    const c = { insert: vi.fn(), update: vi.fn(), select: vi.fn(), single: vi.fn(async () => result), eq: vi.fn() };
    c.insert.mockReturnValue(c);
    c.select.mockReturnValue(c);
    c.update.mockReturnValue(c);
    c.eq.mockReturnValue(c);
    return c;
  }
  const input = { recipientName: "花子", phone: "0912345678", postalCode: "106", city: "臺北市", district: "大安區", addressLine: "森林路 1 號" };

  it("inserts for the session user (never a user id from the client)", async () => {
    const row = { id: ADDR, recipient_name: "花子", phone: "0912345678", postal_code: "106", city: "臺北市", district: "大安區", address_line1: "森林路 1 號", is_default: false };
    const c = chain({ data: row, error: null });
    from.mockReturnValue(c);
    const r = await saveAddressAction({ ...input, user_id: "user-b" });
    expect(c.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "user-a", address_line1: "森林路 1 號", is_default: false }));
    expect(r).toMatchObject({ ok: true, data: { id: ADDR, addressLine: "森林路 1 號" } });
  });

  it("maps the 5-address limit", async () => {
    from.mockReturnValue(chain({ data: null, error: { code: "P0001", message: "MORI_ADDRESS_LIMIT" } }));
    expect(await saveAddressAction(input)).toMatchObject({ ok: false, error: { code: "ADDRESS_LIMIT" } });
  });

  it("keeps the current default when a new default address cannot be inserted", async () => {
    const c = chain({ data: null, error: { code: "P0001", message: "MORI_ADDRESS_LIMIT" } });
    from.mockReturnValue(c);
    const r = await saveAddressAction({ ...input, makeDefault: true });
    expect(r).toMatchObject({ ok: false, error: { code: "ADDRESS_LIMIT" } });
    expect(c.update).not.toHaveBeenCalled();
  });

  it("inserts a new default as non-default, then clears the old default and promotes it", async () => {
    const row = { id: ADDR, recipient_name: "花子", phone: "0912345678", postal_code: "106", city: "臺北市", district: "大安區", address_line1: "森林路 1 號", is_default: false };
    const c = chain({ data: row, error: null });
    c.single.mockResolvedValueOnce({ data: row, error: null }).mockResolvedValueOnce({ data: { ...row, is_default: true }, error: null });
    from.mockReturnValue(c);
    const r = await saveAddressAction({ ...input, makeDefault: true });
    expect(c.insert).toHaveBeenCalledWith(expect.objectContaining({ is_default: false }));
    expect(c.update.mock.calls).toEqual([[{ is_default: false }], [{ is_default: true }]]);
    expect(c.eq).toHaveBeenCalledWith("id", ADDR);
    expect(r).toMatchObject({ ok: true, data: { id: ADDR, isDefault: true } });
  });
});
