import { describe, expect, it } from "vitest";
import { couponFormSchema, couponListParamsSchema, couponState, toCouponPayload, type CouponFormInput } from "./schemas";

const base: CouponFormInput = {
  code: " spring-10 ",
  description: " 春季 ",
  discountType: "percentage",
  discountValue: "10",
  maxDiscount: "200",
  minSubtotal: "",
  usageLimit: "",
  perUserLimit: "1",
  startsAt: "2027-03-01T00:00",
  endsAt: "2027-03-31T23:59",
  isActive: true,
};
const issues = (input: CouponFormInput) => {
  const r = couponFormSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("couponFormSchema", () => {
  it("normalises the code and reads dates as Taipei time", () => {
    const c = couponFormSchema.parse(base);
    expect(c).toMatchObject({ code: "SPRING-10", description: "春季", discountValue: 10, maxDiscount: 200, minSubtotal: null, usageLimit: null });
    expect(c.startsAt).toBe("2027-03-01T00:00:00+08:00");
    expect(toCouponPayload(c)).toMatchObject({ code: "SPRING-10", min_subtotal: 0, max_discount_amount: 200, starts_at: "2027-03-01T00:00:00+08:00" });
  });

  it("rejects bad codes, percentages over 100 and reversed periods", () => {
    expect(issues({ ...base, code: "a b" })).toContain("code");
    expect(issues({ ...base, discountValue: "120" })).toContain("discountValue");
    expect(issues({ ...base, endsAt: "2027-02-01T00:00" })).toContain("endsAt");
    expect(issues({ ...base, perUserLimit: "0" })).toContain("perUserLimit");
    expect(issues({ ...base, usageLimit: "1.5" })).toContain("usageLimit");
  });

  it("allows large fixed amounts and drops the cap", () => {
    const c = couponFormSchema.parse({ ...base, discountType: "fixed_amount", discountValue: "500" });
    expect(toCouponPayload(c).max_discount_amount).toBeNull();
  });
});

describe("couponState", () => {
  const now = Date.parse("2027-03-10T00:00:00+08:00");
  const c = { isActive: true, startsAt: null, endsAt: null, usageLimit: null, usageCount: 0 };
  it("mirrors what checkout would say", () => {
    expect(couponState(c, now)).toBe("active");
    expect(couponState({ ...c, isActive: false }, now)).toBe("inactive");
    expect(couponState({ ...c, startsAt: "2027-04-01T00:00:00+08:00" }, now)).toBe("scheduled");
    expect(couponState({ ...c, endsAt: "2027-03-01T00:00:00+08:00" }, now)).toBe("expired");
    expect(couponState({ ...c, usageLimit: 3, usageCount: 3 }, now)).toBe("usedUp");
  });
});

describe("couponListParamsSchema", () => {
  it("falls back to defaults", () => {
    expect(couponListParamsSchema.parse({ status: "weird", page: "x" })).toEqual({ q: "", status: "", page: 1 });
  });
});
