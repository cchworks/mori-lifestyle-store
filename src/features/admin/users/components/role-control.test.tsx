import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render } from "@/test/render";

const setUserRoleAction = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../actions", () => ({ setUserRoleAction }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const { RoleControl } = await import("./role-control");
const ID = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

beforeEach(() => {
  setUserRoleAction.mockReset();
  router.refresh.mockReset();
});

describe("RoleControl", () => {
  it("asks before granting admin, then refreshes", async () => {
    const user = userEvent.setup();
    setUserRoleAction.mockResolvedValue({ ok: true, data: { role: "admin" } });
    render(<RoleControl userId={ID} name="小花" role="customer" isSelf={false} />);
    await user.click(screen.getByRole("button", { name: "設為管理者" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/小花 將可以進入後台/)).toBeTruthy();
    await user.click(within(dialog).getByRole("button", { name: "確認" }));
    expect(setUserRoleAction).toHaveBeenCalledWith({ userId: ID, role: "admin" });
    expect(await screen.findByText("小花 已改為「管理者」")).toBeTruthy();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("offers no control on your own account", () => {
    render(<RoleControl userId={ID} name="我" role="admin" isSelf />);
    expect(screen.queryByRole("button", { name: /管理者/ })).toBeNull();
    expect(screen.getByText("這是你自己的帳號，無法變更自己的角色。")).toBeTruthy();
  });
});
