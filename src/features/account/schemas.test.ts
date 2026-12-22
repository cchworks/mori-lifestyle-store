import { describe, expect, it } from "vitest";
import { profileUpdateSchema } from "./schemas";

describe("profileUpdateSchema", () => {
  it("normalises a Taiwan mobile number", () => {
    expect(profileUpdateSchema.parse({ displayName: " 小花 ", phone: "0912-345 678" })).toEqual({ displayName: "小花", phone: "0912345678" });
  });

  it("treats an empty phone as no phone", () => {
    expect(profileUpdateSchema.parse({ displayName: "小花", phone: "  " }).phone).toBeNull();
  });

  it.each(["0212345678", "091234567", "+886912345678", "09123456789"])("rejects %s", (phone) => {
    expect(profileUpdateSchema.safeParse({ displayName: "小花", phone }).error?.issues[0]?.message).toContain("手機號碼");
  });

  it("drops fields that members may not change", () => {
    const parsed = profileUpdateSchema.parse({ displayName: "小花", phone: "", role: "admin", id: "someone-else" });
    expect(parsed).toEqual({ displayName: "小花", phone: null });
  });
});
