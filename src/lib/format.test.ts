import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatMobile, formatPrice, fromTaipeiInputValue, toTaipeiInputValue } from "./format";
import { discountZhe } from "./money";

describe("formatPrice", () => {
  it.each([
    [280, "NT$ 280"],
    [1280, "NT$ 1,280"],
    [0, "NT$ 0"],
    [-80, "-NT$ 80"],
  ])("%i → %s", (amount, expected) => {
    expect(formatPrice(amount)).toBe(expected);
  });
});

describe("dates (Asia/Taipei)", () => {
  it("formats YYYY/MM/DD in Taipei time, not UTC", () => {
    // 2026-12-20 18:30 UTC is already the 21st in Taipei (UTC+8)
    expect(formatDate("2026-12-20T18:30:00Z")).toBe("2026/12/21");
    expect(formatDateTime("2026-12-21T06:05:00Z")).toBe("2026/12/21 14:05");
  });
});

describe("formatMobile / discountZhe", () => {
  it("groups Taiwan mobile numbers", () => {
    expect(formatMobile("0912345678")).toBe("0912-345-678");
    expect(formatMobile("12345")).toBe("12345");
  });

  it("expresses discounts as 折", () => {
    expect(discountZhe(480, 600)).toBe("8");
    expect(discountZhe(180, 220)).toBe("82");
  });
});

describe("Taipei datetime-local helpers", () => {
  it("round-trips Taipei wall time", () => {
    expect(toTaipeiInputValue("2027-04-30T15:59:59Z")).toBe("2027-04-30T23:59");
    expect(fromTaipeiInputValue("2027-04-30T23:59")).toBe("2027-04-30T23:59:00+08:00");
    expect(Date.parse(fromTaipeiInputValue("2027-01-01T00:00") ?? "")).toBe(Date.parse("2026-12-31T16:00:00Z"));
  });
  it("rejects malformed values", () => {
    expect(fromTaipeiInputValue("")).toBeNull();
    expect(fromTaipeiInputValue("2027/01/01 10:00")).toBeNull();
  });
});
