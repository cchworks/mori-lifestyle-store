import { expect, type Page } from "@playwright/test";

/**
 * Cache Components keeps the previous route mounted (hidden) after a client
 * navigation, so scope queries to the visible <main>.
 */
export const main = (page: Page) => page.locator("main:visible").first();

/**
 * Navigates and gives the client islands time to hydrate. Network-idle is
 * capped: when the same URL is loaded twice in a row, Chromium can hold the
 * link prefetches open for many seconds (navigation itself is unaffected —
 * clicks still respond in ~100 ms), and that must not stall the suite.
 */
export async function open(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => {});
  return response;
}

export async function login(page: Page, email: string, password: string, from = "/login") {
  await open(page, from);
  const m = main(page);
  await m.getByLabel(/電子信箱/).fill(email);
  await m.getByLabel(/^密碼/).fill(password);
  await m.getByRole("button", { name: "登入", exact: true }).click();
}

export async function loginAndLand(page: Page, email: string, password: string) {
  await login(page, email, password);
  await page.waitForURL("**/account");
  await expect(main(page).getByRole("heading", { level: 1 })).toBeVisible();
}

/** Toasts render outside <main>. */
export const toast = (page: Page, text: string | RegExp) => page.getByText(text).first();
