// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const admin = vi.hoisted(() => ({ value: { id: "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b" } as { id: string } | null }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
vi.mock("@/lib/auth", () => ({ getAdminUser: async () => admin.value }));

const { setUserRoleAction } = await import("./actions");
const SELF = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
const OTHER = "6a1d2b3c-4d5e-4f60-9b7c-8d9e0f1a2b3c";

beforeEach(() => {
  rpc.mockReset();
  admin.value = { id: SELF };
});

describe("setUserRoleAction", () => {
  it("refuses non-admins", async () => {
    admin.value = null;
    expect(await setUserRoleAction({ userId: OTHER, role: "admin" })).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("refuses the admin's own account before calling the database", async () => {
    expect(await setUserRoleAction({ userId: SELF, role: "customer" })).toMatchObject({ ok: false, error: { code: "CANNOT_CHANGE_SELF" } });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects unknown roles", async () => {
    expect(await setUserRoleAction({ userId: OTHER, role: "owner" })).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });

  it("changes another member's role", async () => {
    rpc.mockResolvedValue({ data: "admin", error: null });
    expect(await setUserRoleAction({ userId: OTHER, role: "admin" })).toEqual({ ok: true, data: { role: "admin" } });
    expect(rpc).toHaveBeenCalledWith("admin_set_user_role", { p_user_id: OTHER, p_role: "admin" });
  });

  it("maps database refusals", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "MORI_LAST_ADMIN" } });
    expect(await setUserRoleAction({ userId: OTHER, role: "customer" })).toMatchObject({ ok: false, error: { code: "LAST_ADMIN" } });
  });
});
