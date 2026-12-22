import { describe, expect, it, vi } from "vitest";
import { checkoutErrorMessage, fromDbError, moriCode } from "./errors";

describe("moriCode", () => {
  it.each([
    ["MORI_OUT_OF_STOCK", "OUT_OF_STOCK"],
    ["MORI_COUPON_ALREADY_USED", "COUPON_ALREADY_USED"],
    ["MORI_UNAUTHENTICATED", "SESSION_EXPIRED"],
    ["MORI_SOMETHING_NEW", null],
    ["duplicate key value", null],
    [null, null],
  ])("%s → %s", (message, code) => {
    expect(moriCode(message)).toBe(code);
  });
});

describe("fromDbError", () => {
  it("uses the detail for the coupon minimum", () => {
    expect(fromDbError("x", { code: "P0001", message: "MORI_COUPON_MIN_SUBTOTAL", details: "1500" })).toEqual({
      code: "COUPON_MIN_SUBTOTAL",
      message: "商品小計滿 NT$ 1,500 才能使用這個優惠碼。",
    });
  });

  it("hides unexpected database errors behind a generic message", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(fromDbError("place_order", { code: "42501", message: "permission denied for table orders" })).toEqual({
      code: "UNKNOWN",
      message: checkoutErrorMessage("UNKNOWN"),
    });
    expect(log).toHaveBeenCalled();
  });
});
