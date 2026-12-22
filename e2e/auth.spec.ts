import { expect, test } from "@playwright/test";
import { state as s } from "./support/state";
import { login, loginAndLand, main, open } from "./support/ui";


test.describe("會員登入", () => {
  test("wrong password shows an error and keeps the visitor signed out", async ({ page }) => {
    await login(page, s.customerA.email, "wrong-password-123");
    await expect(main(page).getByText("電子信箱或密碼不正確，請再試一次。")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("protected pages send visitors to login and come back afterwards", async ({ page }) => {
    await open(page, "/account/orders");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Forders/);
    const m = main(page);
    await m.getByLabel(/電子信箱/).fill(s.customerA.email);
    await m.getByLabel(/^密碼/).fill(s.password);
    await m.getByRole("button", { name: "登入", exact: true }).click();
    await page.waitForURL("**/account/orders");
  });

  test("login shows the member's name; logout ends the session", async ({ page }) => {
    await loginAndLand(page, s.customerA.email, s.password);
    await expect(main(page).getByText(`${s.customerA.name}，你好！`)).toBeVisible();

    // Signed in: login page bounces back to the account.
    await open(page, "/login");
    await expect(page).toHaveURL(/\/account$/);

    await main(page).getByRole("button", { name: "登出" }).click();
    await page.waitForURL((url) => url.pathname === "/");
    await open(page, "/account");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
  });
});
