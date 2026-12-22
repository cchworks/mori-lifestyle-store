import { describe, expect, it } from "vitest";
import { loginHref, safeNextPath } from "./safe-redirect";

describe("safeNextPath", () => {
  it.each([
    ["/account", "/account"],
    ["/products?category=notebooks&page=2", "/products?category=notebooks&page=2"],
    ["/cart#summary", "/cart#summary"],
    ["/a/../account", "/account"],
  ])("keeps same-site path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "javascript:alert(1)",
    "evil.com",
    "/\u0000",
    "",
    undefined,
    42,
    "/" + "a".repeat(600),
  ])("rejects %j", (input) => {
    expect(safeNextPath(input)).toBe("/account");
  });

  it("keeps percent-encoded control characters encoded (same-site, no header injection)", () => {
    expect(safeNextPath("/%0d%0aSet-Cookie:x")).toBe("/%0d%0aSet-Cookie:x");
  });

  it("uses the given fallback", () => {
    expect(safeNextPath("//evil.com", "/")).toBe("/");
  });
});

describe("loginHref", () => {
  it("encodes a safe next path", () => {
    expect(loginHref("/account?tab=profile")).toBe("/login?next=%2Faccount%3Ftab%3Dprofile");
  });
  it("drops unsafe or root paths", () => {
    expect(loginHref("//evil.com")).toBe("/login");
    expect(loginHref("/")).toBe("/login");
    expect(loginHref()).toBe("/login");
  });
});
