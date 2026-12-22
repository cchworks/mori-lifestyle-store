import { describe, expect, it } from "vitest";
import { checkoutQuoteRequestSchema, couponCodeSchema, pickupSchema, placeOrderSchema, saveAddressSchema } from "./schemas";

const V1 = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
const ADDR = "0b7e3c4d-1a2b-4c3d-9e8f-112233445566";
const items = [{ variantId: V1, quantity: 2 }];

describe("couponCodeSchema", () => {
  it("trims and upper-cases", () => {
    expect(couponCodeSchema.parse("  welcome10 ")).toBe("WELCOME10");
  });
  it.each(["ab", "SPACE CODE", "折扣碼", "A".repeat(31)])("rejects %s", (code) => {
    expect(couponCodeSchema.safeParse(code).success).toBe(false);
  });
});

describe("checkoutQuoteRequestSchema", () => {
  it("treats an empty coupon as none", () => {
    expect(checkoutQuoteRequestSchema.parse({ items, shippingMethod: "home_delivery", couponCode: "  " }).couponCode).toBeUndefined();
  });
  it.each([
    [[{ variantId: "p-001-v1", quantity: 1 }], "non-UUID id"],
    [[{ variantId: V1, quantity: 11 }], "quantity over 10"],
    [[{ variantId: V1, quantity: 0 }], "zero quantity"],
    [[], "empty cart"],
  ])("rejects %j (%s)", (bad) => {
    expect(checkoutQuoteRequestSchema.safeParse({ items: bad, shippingMethod: "home_delivery" }).success).toBe(false);
  });
  it("never accepts a price field into the parsed output", () => {
    const parsed = checkoutQuoteRequestSchema.parse({ items: [{ variantId: V1, quantity: 1, price: 1 }], shippingMethod: "convenience_store", total: 1 });
    expect(parsed).toEqual({ items: [{ variantId: V1, quantity: 1 }], shippingMethod: "convenience_store", couponCode: undefined });
  });
});

describe("placeOrderSchema", () => {
  it("requires an address id for home delivery", () => {
    const r = placeOrderSchema.safeParse({ shippingMethod: "home_delivery", addressId: "", items });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("請選擇或新增一個收件地址");
  });

  it("normalises pickup phone and trims the store name", () => {
    const r = placeOrderSchema.parse({
      shippingMethod: "convenience_store",
      pickup: { recipientName: " 花子 ", phone: "0912-345-678", storeName: " 森林門市 " },
      items,
      note: "",
    });
    expect(r).toMatchObject({ pickup: { recipientName: "花子", phone: "0912345678", storeName: "森林門市" }, note: undefined });
  });

  it("limits the note to 500 characters", () => {
    expect(placeOrderSchema.safeParse({ shippingMethod: "home_delivery", addressId: ADDR, items, note: "あ".repeat(501) }).success).toBe(false);
  });

  it("rejects an unknown shipping method", () => {
    expect(placeOrderSchema.safeParse({ shippingMethod: "drone", addressId: ADDR, items }).success).toBe(false);
  });
});

describe("pickupSchema / saveAddressSchema", () => {
  it("requires a store name", () => {
    expect(pickupSchema.safeParse({ recipientName: "花子", phone: "0912345678", storeName: "" }).error?.issues[0]?.message).toBe("請輸入取貨門市");
  });
  it("defaults makeDefault to false", () => {
    const a = saveAddressSchema.parse({ recipientName: "花子", phone: "0912345678", postalCode: "106", city: "臺北市", district: "大安區", addressLine: "森林路 1 號" });
    expect(a.makeDefault).toBe(false);
  });
});
