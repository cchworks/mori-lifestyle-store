// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const admin = vi.hoisted(() => ({ value: { id: "admin-a" } as { id: string } | null }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
vi.mock("@/lib/auth", () => ({ getAdminUser: async () => admin.value }));

const { deleteCouponAction, saveCouponAction } = await import("./actions");
const ID = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
const input = {
  code: "zz10",
  description: "",
  discountType: "percentage",
  discountValue: "10",
  maxDiscount: "",
  minSubtotal: "0",
  usageLimit: "5",
  perUserLimit: "1",
  startsAt: "",
  endsAt: "",
  isActive: true,
};

beforeEach(() => {
  rpc.mockReset();
  admin.value = { id: "admin-a" };
});

describe("saveCouponAction", () => {
  it("refuses non-admins before touching the database", async () => {
    admin.value = null;
    expect(await saveCouponAction(null, input)).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("re-validates on the server", async () => {
    expect(await saveCouponAction(null, { ...input, discountValue: "150" })).toMatchObject({ ok: false, error: { code: "INVALID_INPUT", fieldErrors: { discountValue: expect.any(Array) } } });
    expect(await saveCouponAction("not-a-uuid", input)).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("sends the cleaned payload", async () => {
    rpc.mockResolvedValue({ data: ID, error: null });
    expect(await saveCouponAction(null, input)).toEqual({ ok: true, data: { id: ID } });
    expect(rpc).toHaveBeenCalledWith("admin_save_coupon", {
      p_coupon_id: null,
      p_coupon: expect.objectContaining({ code: "ZZ10", discount_type: "percentage", discount_value: 10, usage_limit: 5, starts_at: null }),
    });
  });

  it.each([
    ["MORI_COUPON_CODE_TAKEN", "code"],
    ["MORI_COUPON_IN_USE", "code"],
    ["MORI_COUPON_LIMIT_TOO_LOW", "usageLimit"],
  ])("puts %s on the %s field", async (message, field) => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message } });
    const r = await saveCouponAction(ID, input);
    expect(r).toMatchObject({ ok: false, error: { fieldErrors: { [field]: [expect.any(String)] } } });
    expect(JSON.stringify(r)).not.toContain("MORI_");
  });
});

describe("deleteCouponAction", () => {
  it("reports a used coupon in zh-TW", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_COUPON_IN_USE" } });
    expect(await deleteCouponAction({ couponId: ID })).toMatchObject({ ok: false, error: { code: "COUPON_IN_USE", message: expect.stringContaining("停用") } });
  });
});
