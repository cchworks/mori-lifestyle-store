import { describe, expect, it } from "vitest";
import { taiwanAddressSchema, taiwanMobileSchema } from "./taiwan";

describe("taiwanMobileSchema", () => {
  it.each(["0912345678", "0912-345-678", " 0912 345 678 "])("accepts %s", (v) => {
    expect(taiwanMobileSchema.parse(v)).toBe("0912345678");
  });

  it.each(["", "02-2345-6789", "091234567", "+886912345678"])("rejects %s", (v) => {
    expect(taiwanMobileSchema.safeParse(v).success).toBe(false);
  });
});

describe("taiwanAddressSchema", () => {
  const valid = {
    recipientName: "王小美",
    phone: "0912-345-678",
    postalCode: "106",
    city: "臺北市",
    district: "大安區",
    addressLine: "復興南路一段 100 號 5 樓",
  };

  it("accepts a complete address and normalises the phone", () => {
    expect(taiwanAddressSchema.parse(valid).phone).toBe("0912345678");
  });

  it("accepts 5-digit postal codes and rejects others", () => {
    expect(taiwanAddressSchema.safeParse({ ...valid, postalCode: "10651" }).success).toBe(true);
    expect(taiwanAddressSchema.safeParse({ ...valid, postalCode: "1065" }).success).toBe(false);
  });

  it("only accepts the 22 counties/cities", () => {
    expect(taiwanAddressSchema.safeParse({ ...valid, city: "北京市" }).success).toBe(false);
  });
});
