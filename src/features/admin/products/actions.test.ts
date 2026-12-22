// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { validInput } from "./test-fixtures";

const rpc = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());
const remove = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const admin = vi.hoisted(() => ({ value: { id: "admin-a" } as { id: string } | null }));
const updateTag = vi.hoisted(() => vi.fn());

vi.mock("next/cache", async (orig) => ({ ...(await orig<typeof import("next/cache")>()), updateTag }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ rpc, from, storage: { from: () => ({ remove }) } }),
}));
vi.mock("@/lib/auth", () => ({ getAdminUser: async () => admin.value }));

const { saveProductAction, deleteProductAction, setProductStatusAction, addProductImageAction } = await import("./actions");

const PID = "11111111-2222-4333-8444-555555555555";
const IMG = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

beforeEach(() => {
  rpc.mockReset();
  from.mockReset();
  remove.mockClear();
  updateTag.mockClear();
  admin.value = { id: "admin-a" };
});

describe("admin product actions: authorization", () => {
  it("refuses non-admins before touching the database", async () => {
    admin.value = null;
    const results = await Promise.all([
      saveProductAction(null, validInput()),
      setProductStatusAction({ productId: PID, status: "active" }),
      deleteProductAction({ productId: PID }),
      addProductImageAction({ productId: PID, storagePath: `${PID}/${IMG}.png`, alt: "a", width: null, height: null }),
    ]);
    for (const r of results) expect(r).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(rpc).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("maps a database refusal (MORI_FORBIDDEN) to FORBIDDEN without leaking DB text", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_FORBIDDEN" } });
    const r = await setProductStatusAction({ productId: PID, status: "active" });
    expect(r).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
  });
});

describe("saveProductAction", () => {
  it("re-validates input on the server", async () => {
    const r = await saveProductAction(null, { ...validInput(), slug: "Not a slug!" });
    expect(r).toMatchObject({ ok: false, error: { code: "INVALID_INPUT", fieldErrors: { slug: expect.any(Array) } } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects a malformed product id", async () => {
    expect(await saveProductAction("nope", validInput())).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });

  it("creates through admin_save_product and refreshes the storefront cache", async () => {
    rpc.mockResolvedValue({ data: PID, error: null });
    const r = await saveProductAction(null, validInput());
    expect(r).toEqual({ ok: true, data: { id: PID } });
    expect(rpc).toHaveBeenCalledWith("admin_save_product", expect.objectContaining({ p_product_id: null }));
    const args = rpc.mock.calls[0]?.[1] as { p_variants: { price: number }[] };
    expect(args.p_variants[0]?.price).toBe(480);
    expect(updateTag).toHaveBeenCalledWith("catalog");
  });

  it("returns a taken slug as a field error", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_SLUG_TAKEN" } });
    const r = await saveProductAction(PID, validInput());
    expect(r).toMatchObject({ ok: false, error: { code: "SLUG_TAKEN", fieldErrors: { slug: [expect.any(String)] } } });
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe("deleteProductAction", () => {
  it("removes the product's image files after the row is deleted", async () => {
    rpc.mockResolvedValue({ data: [`${PID}/${IMG}.png`], error: null });
    expect(await deleteProductAction({ productId: PID })).toEqual({ ok: true, data: null });
    expect(remove).toHaveBeenCalledWith([`${PID}/${IMG}.png`]);
  });

  it("refuses to delete ordered products", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_PRODUCT_HAS_ORDERS" } });
    expect(await deleteProductAction({ productId: PID })).toMatchObject({ ok: false, error: { code: "HAS_ORDERS" } });
    expect(remove).not.toHaveBeenCalled();
  });
});
