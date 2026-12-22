import { describe, expect, it } from "vitest";
import { passwordSchema, resetPasswordSchema, signInSchema, signUpSchema } from "./schemas";

const errorsOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));

describe("passwordSchema", () => {
  it.each(["mori2026", "A1b2c3d4", "長密碼abc12345"])("accepts %s", (pw) => {
    expect(passwordSchema.safeParse(pw).success).toBe(true);
  });

  it.each([
    ["", "請輸入密碼"],
    ["abc123", "密碼至少需要 8 個字元"],
    ["abcdefgh", "密碼需同時包含英文字母與數字"],
    ["12345678", "密碼需同時包含英文字母與數字"],
    ["a1".repeat(37), "密碼請勿超過 72 個字元"],
  ])("rejects %j with %s", (pw, message) => {
    expect(passwordSchema.safeParse(pw).error?.issues[0]?.message).toBe(message);
  });
});

describe("signUpSchema", () => {
  const valid = { displayName: " 小花 ", email: " Hana@Example.COM ", password: "mori2026", confirmPassword: "mori2026" };

  it("trims the name and normalises the email", () => {
    const r = signUpSchema.parse(valid);
    expect(r.displayName).toBe("小花");
    expect(r.email).toBe("hana@example.com");
  });

  it("reports mismatched passwords on confirmPassword", () => {
    const r = signUpSchema.safeParse({ ...valid, confirmPassword: "mori2027" });
    expect(errorsOf(r)).toEqual({ confirmPassword: "兩次輸入的密碼不一致" });
  });

  it("requires a display name and a valid email", () => {
    const r = signUpSchema.safeParse({ ...valid, displayName: "  ", email: "hana@" });
    expect(errorsOf(r)).toMatchObject({ displayName: "請輸入顯示名稱", email: expect.stringContaining("格式不正確") });
  });
});

describe("signInSchema", () => {
  it("only checks that a password is present", () => {
    expect(signInSchema.safeParse({ email: "hana@example.com", password: "old" }).success).toBe(true);
    expect(errorsOf(signInSchema.safeParse({ email: "hana@example.com", password: "" }))).toEqual({ password: "請輸入密碼" });
  });
});

describe("resetPasswordSchema", () => {
  it("applies the password rules and confirmation", () => {
    expect(resetPasswordSchema.safeParse({ password: "mori2026", confirmPassword: "mori2026" }).success).toBe(true);
    expect(errorsOf(resetPasswordSchema.safeParse({ password: "short1", confirmPassword: "short1" }))).toHaveProperty("password");
  });
});
