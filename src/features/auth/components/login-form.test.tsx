import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render } from "@/test/render";

const signInAction = vi.hoisted(() => vi.fn());
const params = vi.hoisted(() => ({ value: new URLSearchParams() }));

vi.mock("../actions", () => ({ signInAction }));
vi.mock("next/navigation", () => ({ useSearchParams: () => params.value }));

const { LoginForm } = await import("./login-form");

beforeEach(() => {
  signInAction.mockReset();
  params.value = new URLSearchParams();
});

describe("LoginForm", () => {
  it("validates on the client before calling the server", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "登入" }));

    expect(await screen.findByText("請輸入電子信箱")).toBeTruthy();
    expect(screen.getByText("請輸入密碼")).toBeTruthy();
    expect(screen.getByLabelText(/電子信箱/)).toHaveProperty("ariaInvalid", "true");
    expect(signInAction).not.toHaveBeenCalled();
  });

  it("sends credentials with the next path and shows the server error", async () => {
    const user = userEvent.setup();
    params.value = new URLSearchParams("next=/cart");
    signInAction.mockResolvedValue({ ok: false, error: { code: "INVALID_CREDENTIALS", message: "電子信箱或密碼不正確，請再試一次。" } });
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/電子信箱/), "hana@example.com");
    await user.type(screen.getByLabelText(/^密碼/), "mori2026");
    await user.click(screen.getByRole("button", { name: "登入" }));

    expect((await screen.findByRole("alert")).textContent).toContain("電子信箱或密碼不正確");
    expect(signInAction).toHaveBeenCalledWith({ email: "hana@example.com", password: "mori2026", next: "/cart" });
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    const input = screen.getByLabelText(/^密碼/);
    expect(input.getAttribute("type")).toBe("password");
    await user.click(screen.getByRole("button", { name: "顯示密碼" }));
    expect(input.getAttribute("type")).toBe("text");
    expect(screen.getByRole("button", { name: "隱藏密碼" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("explains an expired email link", () => {
    params.value = new URLSearchParams("error=link");
    render(<LoginForm />);
    expect(screen.getByRole("alert").textContent).toContain("驗證連結無法使用");
  });
});
