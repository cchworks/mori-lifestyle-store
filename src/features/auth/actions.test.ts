// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
}));
const currentUser = vi.hoisted(() => ({ value: null as { id: string; email: string | null } | null }));

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => currentUser.value }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));

vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://mori.test");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_1234567890abcdef");

const { requestPasswordResetAction, signInAction, signOutAction, signUpAction, updatePasswordAction } = await import("./actions");

const authError = (code: string, status = 400) => ({ code, status, message: code, name: "AuthApiError" });

beforeEach(() => {
  for (const fn of Object.values(auth)) fn.mockReset();
  currentUser.value = null;
});

describe("signInAction", () => {
  it("redirects to a safe next path on success", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });
    await expect(signInAction({ email: "Hana@Example.com", password: "mori2026", next: "/cart" })).rejects.toThrow("REDIRECT:/cart");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "hana@example.com", password: "mori2026" });
  });

  it("ignores an open-redirect next", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });
    await expect(signInAction({ email: "hana@example.com", password: "x", next: "//evil.com" })).rejects.toThrow("REDIRECT:/account");
  });

  it("maps wrong credentials without saying which part was wrong", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: authError("invalid_credentials") });
    expect(await signInAction({ email: "hana@example.com", password: "nope" })).toEqual({
      ok: false,
      error: { code: "INVALID_CREDENTIALS", message: "電子信箱或密碼不正確，請再試一次。" },
    });
  });

  it.each([
    [authError("email_not_confirmed"), "EMAIL_NOT_CONFIRMED"],
    [authError("over_request_rate_limit", 429), "RATE_LIMITED"],
    [{ status: 429 }, "RATE_LIMITED"],
    [authError("something_new", 500), "UNKNOWN"],
  ])("maps %j to %s", async (error, code) => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error });
    expect(await signInAction({ email: "hana@example.com", password: "x" })).toMatchObject({ ok: false, error: { code } });
  });

  it("re-validates on the server and never calls Supabase with bad input", async () => {
    const r = await signInAction({ email: "not-an-email", password: "" });
    expect(r).toMatchObject({ ok: false, error: { code: "INVALID_INPUT", fieldErrors: { email: expect.any(Array), password: ["請輸入密碼"] } } });
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });
});

describe("signUpAction", () => {
  const input = { displayName: "小花", email: "hana@example.com", password: "mori2026", confirmPassword: "mori2026" };

  it("asks for email confirmation, passing only the display name as metadata", async () => {
    auth.signUp.mockResolvedValue({ data: { user: { id: "u1" }, session: null }, error: null });
    expect(await signUpAction({ ...input, role: "admin" })).toEqual({ ok: true, data: { email: "hana@example.com" } });
    expect(auth.signUp).toHaveBeenCalledWith({
      email: "hana@example.com",
      password: "mori2026",
      options: {
        data: { display_name: "小花" },
        emailRedirectTo: "https://mori.test/auth/callback?next=%2Faccount%3Fwelcome%3D1",
      },
    });
  });

  it("redirects straight away when confirmation is off", async () => {
    auth.signUp.mockResolvedValue({ data: { user: { id: "u1" }, session: { access_token: "x" } }, error: null });
    await expect(signUpAction({ ...input, next: "/cart" })).rejects.toThrow("REDIRECT:/cart");
  });

  it("enforces the password policy on the server", async () => {
    const r = await signUpAction({ ...input, password: "abcdefgh", confirmPassword: "abcdefgh" });
    expect(r).toMatchObject({ ok: false, error: { fieldErrors: { password: ["密碼需同時包含英文字母與數字"] } } });
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("maps a weak password rejected by Supabase", async () => {
    auth.signUp.mockResolvedValue({ data: { user: null, session: null }, error: authError("weak_password", 422) });
    expect(await signUpAction(input)).toMatchObject({ ok: false, error: { code: "WEAK_PASSWORD" } });
  });
});

describe("requestPasswordResetAction", () => {
  it("answers the same whether or not the email exists", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: authError("user_not_found", 404) });
    expect(await requestPasswordResetAction({ email: "nobody@example.com" })).toEqual({ ok: true, data: { email: "nobody@example.com" } });
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("nobody@example.com", {
      redirectTo: "https://mori.test/auth/callback?next=%2Freset-password",
    });
  });

  it("does surface rate limits", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: authError("over_email_send_rate_limit", 429) });
    expect(await requestPasswordResetAction({ email: "hana@example.com" })).toMatchObject({ ok: false, error: { code: "RATE_LIMITED" } });
  });
});

describe("updatePasswordAction", () => {
  const input = { password: "newpass2026", confirmPassword: "newpass2026" };

  it("requires a session", async () => {
    expect(await updatePasswordAction(input)).toMatchObject({ ok: false, error: { code: "SESSION_EXPIRED" } });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password and goes to the account page", async () => {
    currentUser.value = { id: "u1", email: "hana@example.com" };
    auth.updateUser.mockResolvedValue({ data: {}, error: null });
    await expect(updatePasswordAction(input)).rejects.toThrow("REDIRECT:/account?updated=password");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "newpass2026" });
  });

  it("maps reusing the same password", async () => {
    currentUser.value = { id: "u1", email: "hana@example.com" };
    auth.updateUser.mockResolvedValue({ data: {}, error: authError("same_password", 422) });
    expect(await updatePasswordAction(input)).toMatchObject({ ok: false, error: { code: "SAME_PASSWORD" } });
  });
});

describe("signOutAction", () => {
  it("signs out this device and goes home", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    await expect(signOutAction()).rejects.toThrow("REDIRECT:/");
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
});
