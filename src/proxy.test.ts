// @vitest-environment node
import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ userId: null as string | null, admin: false }));

vi.mock("@/lib/supabase/update-session", () => ({
  updateSession: vi.fn(async () => ({
    response: NextResponse.next(),
    userId: session.userId,
    isAdmin: async () => session.admin,
    carry: <T extends NextResponse>(r: T) => {
      r.cookies.set("sb-test-auth-token", "refreshed");
      return r;
    },
  })),
}));

const { proxy } = await import("./proxy");

const run = (path: string) => proxy(new NextRequest(new URL(path, "http://localhost")));
const rewrittenTo = (res: Response) => res.headers.get("x-middleware-rewrite");
const location = (res: Response) => res.headers.get("location");

beforeEach(() => {
  session.userId = null;
  session.admin = false;
});

describe("proxy: catalog 404s", () => {
  it.each(["/products/mochi-bunny-plush", "/categories/scents", "/products", "/"])("passes %s through", async (path) => {
    const res = await run(path);
    expect(rewrittenTo(res)).toBeNull();
    expect(location(res)).toBeNull();
  });

  it.each(["/products/does-not-exist", "/categories/nope", "/products/%E0%A4%A"])(
    "rewrites unknown or malformed slug %s to the not-found route",
    async (path) => {
      expect(rewrittenTo(await run(path))).toBe("http://localhost/_unknown");
    },
  );
});

describe("proxy: catalog lookup failure", () => {
  it("fails open (no 404) when the slug list cannot be loaded", async () => {
    const source = await import("@/features/catalog/source");
    const slugs = await import("@/features/catalog/slugs");
    slugs.resetSlugCache();
    const spy = vi.spyOn(source, "loadSlugs").mockRejectedValueOnce(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(rewrittenTo(await run("/products/anything"))).toBeNull();
    expect(spy).toHaveBeenCalled();
    slugs.resetSlugCache();
  });
});

describe("proxy: route guards", () => {
  it("sends signed-out visitors from /account to login with next", async () => {
    const res = await run("/account?tab=profile");
    expect(res.status).toBe(307);
    expect(location(res)).toBe("http://localhost/login?next=%2Faccount%3Ftab%3Dprofile");
  });

  it("also guards nested account pages", async () => {
    expect(location(await run("/account/orders"))).toBe("http://localhost/login?next=%2Faccount%2Forders");
  });

  it("requires login for checkout and payment (decision A4)", async () => {
    expect(location(await run("/checkout"))).toBe("http://localhost/login?next=%2Fcheckout");
    expect(location(await run("/checkout/pay/MORI-20261222-ABC123"))).toBe("http://localhost/login?next=%2Fcheckout%2Fpay%2FMORI-20261222-ABC123");
    session.userId = "user-a";
    expect(location(await run("/checkout"))).toBeNull();
  });

  it("does not guard look-alike paths", async () => {
    expect(location(await run("/accounting"))).toBeNull();
  });

  it("lets signed-in members into /account", async () => {
    session.userId = "user-a";
    expect(location(await run("/account"))).toBeNull();
  });

  it("sends signed-in members away from login to a safe next path", async () => {
    session.userId = "user-a";
    expect(location(await run("/login?next=/cart"))).toBe("http://localhost/cart");
    expect(location(await run("/register?next=//evil.com"))).toBe("http://localhost/account");
    expect(location(await run("/login?next=https://evil.com"))).toBe("http://localhost/account");
  });

  it("keeps refreshed auth cookies on redirects", async () => {
    const res = await run("/account");
    expect(res.headers.get("set-cookie")).toContain("sb-test-auth-token=refreshed");
  });
});

describe("proxy: admin area", () => {
  it.each(["/admin", "/admin/products", "/admin/products/new"])("hides %s from signed-out visitors (404, not a login redirect)", async (path) => {
    const res = await run(path);
    expect(rewrittenTo(res)).toBe("http://localhost/_unknown");
    expect(location(res)).toBeNull();
  });

  it("hides the admin area from signed-in customers", async () => {
    session.userId = "user-a";
    expect(rewrittenTo(await run("/admin/products"))).toBe("http://localhost/_unknown");
  });

  it("lets admins in", async () => {
    session.userId = "admin-a";
    session.admin = true;
    const res = await run("/admin/products?page=2");
    expect(rewrittenTo(res)).toBeNull();
    expect(location(res)).toBeNull();
  });

  it("does not guard look-alike paths", async () => {
    expect(rewrittenTo(await run("/administrator"))).toBeNull();
  });
});
