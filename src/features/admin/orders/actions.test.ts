// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const admin = vi.hoisted(() => ({ value: { id: "admin-a" } as { id: string } | null }));
const updateTag = vi.hoisted(() => vi.fn());

vi.mock("next/cache", async (orig) => ({ ...(await orig<typeof import("next/cache")>()), updateTag }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
vi.mock("@/lib/auth", () => ({ getAdminUser: async () => admin.value }));

const { setTrackingNumberAction, updateOrderStatusAction } = await import("./actions");
const ID = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

beforeEach(() => {
  rpc.mockReset();
  updateTag.mockClear();
  admin.value = { id: "admin-a" };
});

describe("updateOrderStatusAction", () => {
  it("refuses non-admins before touching the database", async () => {
    admin.value = null;
    expect(await updateOrderStatusAction({ orderId: ID, status: "processing", note: "", tracking: "" })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("re-validates on the server (tracking needed to ship)", async () => {
    expect(await updateOrderStatusAction({ orderId: ID, status: "shipped", note: "", tracking: "" })).toMatchObject({
      ok: false,
      error: { code: "INVALID_INPUT", fieldErrors: { tracking: expect.any(Array) } },
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("sends only the target status, note and tracking number", async () => {
    rpc.mockResolvedValue({ data: "shipped", error: null });
    expect(await updateOrderStatusAction({ orderId: ID, status: "shipped", note: "宅配", tracking: "tw123", total: 1 })).toEqual({ ok: true, data: { status: "shipped" } });
    expect(rpc).toHaveBeenCalledWith("admin_update_order_status", { p_order_id: ID, p_status: "shipped", p_note: "宅配", p_tracking: "TW123" });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it.each(["cancelled", "refunded"] as const)("refreshes the catalog after %s (stock / sold count change)", async (status) => {
    rpc.mockResolvedValue({ data: status, error: null });
    await updateOrderStatusAction({ orderId: ID, status, note: "", tracking: "" });
    expect(rpc).toHaveBeenCalledWith("admin_update_order_status", { p_order_id: ID, p_status: status });
    expect(updateTag).toHaveBeenCalledWith("catalog");
  });

  it("maps a stale status to INVALID_TRANSITION without leaking the DB text", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_INVALID_TRANSITION" } });
    const r = await updateOrderStatusAction({ orderId: ID, status: "delivered", note: "", tracking: "" });
    expect(r).toMatchObject({ ok: false, error: { code: "INVALID_TRANSITION" } });
    expect(JSON.stringify(r)).not.toContain("MORI_");
  });
});

describe("setTrackingNumberAction", () => {
  it("refuses non-admins", async () => {
    admin.value = null;
    expect(await setTrackingNumberAction({ orderId: ID, tracking: "TW1" })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("saves the cleaned number", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await setTrackingNumberAction({ orderId: ID, tracking: " tw-9 " })).toEqual({ ok: true, data: { tracking: "TW-9" } });
    expect(rpc).toHaveBeenCalledWith("admin_set_tracking_number", { p_order_id: ID, p_tracking: "TW-9" });
  });

  it("puts a database refusal on the field", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_TRACKING_REQUIRED" } });
    expect(await setTrackingNumberAction({ orderId: ID, tracking: "TW1" })).toMatchObject({ ok: false, error: { code: "TRACKING_REQUIRED", fieldErrors: { tracking: [expect.any(String)] } } });
  });
});
