import { describe, expect, it } from "vitest";
import { isExpired, orderNumberSchema, toMedia, toShippingSnapshot } from "./utils";

describe("orderNumberSchema", () => {
  it.each(["MORI-20261222-ABC123", "MORI-20270101-000000"])("accepts %s", (n) => expect(orderNumberSchema.safeParse(n).success).toBe(true));
  it.each(["mori-20261222-abc123", "MORI-2026122-ABC123", "MORI-20261222-ABC123' or 1=1", ""])("rejects %s", (n) =>
    expect(orderNumberSchema.safeParse(n).success).toBe(false),
  );
});

describe("toShippingSnapshot", () => {
  it("maps a home-delivery snapshot", () => {
    expect(
      toShippingSnapshot({ type: "home_delivery", recipient_name: "花子", phone: "0912345678", postal_code: "106", city: "臺北市", district: "大安區", address_line1: "森林路 1 號" }),
    ).toEqual({ type: "home_delivery", recipientName: "花子", phone: "0912345678", postalCode: "106", city: "臺北市", district: "大安區", addressLine: "森林路 1 號" });
  });
  it("maps a pickup snapshot and rejects junk", () => {
    expect(toShippingSnapshot({ type: "convenience_store", recipient_name: "花子", phone: "0912345678", store_name: "森林門市" })).toMatchObject({ storeName: "森林門市" });
    expect(toShippingSnapshot({ type: "teleport" })).toBeNull();
  });
});

describe("toMedia / isExpired", () => {
  it("falls back to a neutral frame for a broken snapshot", () => {
    expect(toMedia(null).tint).toBe("mochi");
  });
  it("only pending orders past their deadline are expired", () => {
    const past = new Date(Date.now() - 1000).toISOString();
    expect(isExpired({ status: "pending_payment", expiresAt: past })).toBe(true);
    expect(isExpired({ status: "paid", expiresAt: past })).toBe(false);
  });
});
