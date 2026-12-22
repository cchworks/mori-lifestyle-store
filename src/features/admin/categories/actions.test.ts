// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());
const admin = vi.hoisted(() => ({ value: { id: "admin-a" } as { id: string } | null }));
const updateTag = vi.hoisted(() => vi.fn());

vi.mock("next/cache", async (orig) => ({ ...(await orig<typeof import("next/cache")>()), updateTag }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc, from }) }));
vi.mock("@/lib/auth", () => ({ getAdminUser: async () => admin.value }));

const { saveCategoryAction, moveCategoryAction, deleteCategoryAction, setCategoryActiveAction } = await import("./actions");

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const input = { name: "居家", slug: "home", nameJp: "", description: "", icon: "home", tint: "sora", isActive: true };

/** from("categories").select().order().order() → the ids in display order */
const orderQuery = (ids: string[]) => {
  const q = { order: vi.fn(() => q), then: (resolve: (v: unknown) => void) => resolve({ data: ids.map((id) => ({ id })), error: null }) };
  return { select: () => q };
};

beforeEach(() => {
  rpc.mockReset();
  from.mockReset();
  updateTag.mockClear();
  admin.value = { id: "admin-a" };
});

describe("category actions", () => {
  it("refuse non-admins before touching the database", async () => {
    admin.value = null;
    const results = await Promise.all([
      saveCategoryAction(null, input),
      moveCategoryAction({ categoryId: A, direction: "up" }),
      deleteCategoryAction({ categoryId: A }),
      setCategoryActiveAction({ categoryId: A, isActive: false }),
    ]);
    for (const r of results) expect(r).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(rpc).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });

  it("creates through admin_save_category and refreshes the catalog", async () => {
    rpc.mockResolvedValue({ data: A, error: null });
    expect(await saveCategoryAction(null, { ...input, slug: "Home" })).toEqual({ ok: true, data: { id: A } });
    expect(rpc).toHaveBeenCalledWith("admin_save_category", { p_category_id: null, p_category: expect.objectContaining({ slug: "home", icon_key: "home" }) });
    expect(updateTag).toHaveBeenCalledWith("catalog");
  });

  it("returns a taken slug as a field error with category wording", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_SLUG_TAKEN" } });
    const r = await saveCategoryAction(A, input);
    expect(r).toMatchObject({ ok: false, error: { code: "SLUG_TAKEN", fieldErrors: { slug: ["這個網址代稱已被其他分類使用"] } } });
  });

  it("swaps one category with its neighbour and sends the full order", async () => {
    from.mockReturnValue(orderQuery([A, B, C]));
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await moveCategoryAction({ categoryId: B, direction: "up" })).toEqual({ ok: true, data: null });
    expect(rpc).toHaveBeenCalledWith("admin_reorder_categories", { p_ids: [B, A, C] });
  });

  it("does nothing when moving past the end", async () => {
    from.mockReturnValue(orderQuery([A, B, C]));
    expect(await moveCategoryAction({ categoryId: C, direction: "down" })).toEqual({ ok: true, data: null });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("refuses to delete a category that still has products", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_CATEGORY_HAS_PRODUCTS" } });
    expect(await deleteCategoryAction({ categoryId: A })).toMatchObject({ ok: false, error: { code: "CATEGORY_HAS_PRODUCTS" } });
    expect(updateTag).not.toHaveBeenCalled();
  });
});
