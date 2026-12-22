// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const currentUser = vi.hoisted(() => ({ value: { id: "user-a", email: "a@example.com" } as { id: string; email: string } | null }));
const from = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ from }) }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => currentUser.value }));

const { savePendingWishlistAction, setWishlistItemAction } = await import("./actions");

const P1 = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
const P2 = "0b7e3c4d-1a2b-4c3d-9e8f-112233445566";

/** Chainable query builder whose terminal await resolves to `result`. */
function chain(result: unknown) {
  const c: Record<string, ReturnType<typeof vi.fn>> & { then?: unknown } = {};
  for (const m of ["upsert", "delete", "select", "eq", "in"]) c[m] = vi.fn(() => c);
  c.then = (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return c;
}

beforeEach(() => {
  from.mockReset();
  currentUser.value = { id: "user-a", email: "a@example.com" };
});

describe("setWishlistItemAction", () => {
  it("saves for the session user, never a user id from the client", async () => {
    const c = chain({ error: null });
    from.mockReturnValue(c);
    const r = await setWishlistItemAction({ productId: P1, saved: true, userId: "user-b" });
    expect(r).toEqual({ ok: true, data: { productId: P1, saved: true } });
    expect(from).toHaveBeenCalledWith("wishlist_items");
    expect(c.upsert).toHaveBeenCalledWith({ user_id: "user-a", product_id: P1 }, { onConflict: "user_id,product_id", ignoreDuplicates: true });
  });

  it("removes only the caller's row", async () => {
    const c = chain({ error: null });
    from.mockReturnValue(c);
    await setWishlistItemAction({ productId: P1, saved: false });
    expect(c.delete).toHaveBeenCalled();
    expect(c.eq).toHaveBeenCalledWith("user_id", "user-a");
    expect(c.eq).toHaveBeenCalledWith("product_id", P1);
  });

  it("requires login and does not touch the database", async () => {
    currentUser.value = null;
    expect(await setWishlistItemAction({ productId: P1, saved: true })).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
    expect(from).not.toHaveBeenCalled();
  });

  it("rejects ids that are not UUIDs", async () => {
    expect(await setWishlistItemAction({ productId: "p-001", saved: true })).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    expect(from).not.toHaveBeenCalled();
  });

  it("maps RLS refusals (hidden products) and the 100-item limit", async () => {
    from.mockReturnValue(chain({ error: { code: "42501", message: "new row violates row-level security policy" } }));
    expect(await setWishlistItemAction({ productId: P1, saved: true })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    from.mockReturnValue(chain({ error: { code: "P0001", message: "MORI_WISHLIST_LIMIT" } }));
    expect(await setWishlistItemAction({ productId: P1, saved: true })).toMatchObject({ ok: false, error: { code: "LIMIT_REACHED", message: "收藏最多 100 件商品，請先移除一些再加入。" } });
  });
});

describe("savePendingWishlistAction", () => {
  it("saves only products that are still visible, for the session user", async () => {
    const lookup = chain({ data: [{ id: P2 }], error: null });
    const save = chain({ error: null });
    from.mockReturnValueOnce(lookup).mockReturnValueOnce(save);
    const r = await savePendingWishlistAction([P1, P2, P2]);
    expect(lookup.in).toHaveBeenCalledWith("id", [P1, P2]);
    expect(save.upsert).toHaveBeenCalledWith([{ user_id: "user-a", product_id: P2 }], { onConflict: "user_id,product_id", ignoreDuplicates: true });
    expect(r).toEqual({ ok: true, data: { saved: 1 } });
  });

  it("does nothing when signed out", async () => {
    currentUser.value = null;
    expect(await savePendingWishlistAction([P1])).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
    expect(from).not.toHaveBeenCalled();
  });
});
