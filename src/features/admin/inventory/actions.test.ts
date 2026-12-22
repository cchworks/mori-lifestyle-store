// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const admin = vi.hoisted(() => ({ value: { id: "admin-a" } as { id: string } | null }));
const updateTag = vi.hoisted(() => vi.fn());

vi.mock("next/cache", async (orig) => ({ ...(await orig<typeof import("next/cache")>()), updateTag }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
vi.mock("@/lib/auth", () => ({ getAdminUser: async () => admin.value }));

const { adjustStockAction } = await import("./actions");
const V = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

beforeEach(() => {
  rpc.mockReset();
  updateTag.mockClear();
  admin.value = { id: "admin-a" };
});

describe("adjustStockAction", () => {
  it("refuses non-admins", async () => {
    admin.value = null;
    expect(await adjustStockAction({ variantId: V, reason: "restock", quantity: "5", note: "" })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("re-validates on the server", async () => {
    expect(await adjustStockAction({ variantId: V, reason: "restock", quantity: "0", note: "" })).toMatchObject({ ok: false, error: { code: "INVALID_INPUT", fieldErrors: { quantity: expect.any(Array) } } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("sends a quantity and reason, never a new total, and refreshes the catalog", async () => {
    rpc.mockResolvedValue({ data: 17, error: null });
    expect(await adjustStockAction({ variantId: V, reason: "restock", quantity: "5", note: "到貨", stock: 999 })).toEqual({ ok: true, data: { stock: 17 } });
    expect(rpc).toHaveBeenCalledWith("admin_adjust_inventory", { p_variant_id: V, p_reason: "restock", p_quantity: 5, p_note: "到貨" });
    expect(updateTag).toHaveBeenCalledWith("catalog");
  });

  it.each([
    ["MORI_STOCK_NEGATIVE", "STOCK_NEGATIVE"],
    ["MORI_NO_CHANGE", "NO_CHANGE"],
  ])("puts %s on the quantity field", async (message, code) => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message } });
    const r = await adjustStockAction({ variantId: V, reason: "damaged", quantity: "5", note: "" });
    expect(r).toMatchObject({ ok: false, error: { code, fieldErrors: { quantity: [expect.any(String)] } } });
    expect(updateTag).not.toHaveBeenCalled();
  });
});
