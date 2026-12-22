import { expect, test } from "@playwright/test";
import { state as s } from "./support/state";
import { main, open, toast } from "./support/ui";

const stored = (page: import("@playwright/test").Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("mori-guest-cart") ?? "{}") as { state?: { items: { variantId: string; quantity: number }[] } });

test.describe("購物車操作", () => {
  test("add, change quantity, remove with undo, and keep the cart after reload", async ({ page }) => {
    await open(page, `/products/${s.product.slug}`);
    await main(page).getByRole("button", { name: "加入購物車", exact: true }).click();
    await expect(toast(page, "已加入購物車！")).toBeVisible();
    // Only ids and quantities are stored in the browser — never prices.
    expect((await stored(page)).state?.items).toEqual([{ variantId: s.product.variantId, quantity: 1 }]);

    await page.getByRole("button", { name: /^購物車，共/ }).first().click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByRole("link", { name: s.product.name })).toBeVisible();
    await page.keyboard.press("Escape");

    await open(page, "/cart");
    const cart = main(page);
    await expect(cart.getByRole("link", { name: s.product.name })).toBeVisible();
    await cart.getByRole("button", { name: `增加「${s.product.name}」數量` }).click();
    await expect.poll(async () => (await stored(page)).state?.items[0]?.quantity).toBe(2);
    // Server-priced total: 2 × unit price appears in the summary.
    const twice = `NT$ ${(s.product.price * 2).toLocaleString("en-US")}`;
    await expect(cart.getByRole("complementary").getByText(twice).first()).toBeVisible();

    await page.reload();
    await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => {});
    await expect(main(page).getByRole("link", { name: s.product.name })).toBeVisible();

    await main(page).getByRole("button", { name: `從購物車移除「${s.product.name}」` }).click();
    await expect(main(page).getByText("購物車還空空的")).toBeVisible();
    await page.getByRole("button", { name: "復原" }).click();
    await expect(main(page).getByRole("link", { name: s.product.name })).toBeVisible();
    expect((await stored(page)).state?.items).toEqual([{ variantId: s.product.variantId, quantity: 2 }]);
  });

  test("a tampered cart cannot change prices: unknown ids are dropped by the server quote", async ({ page, request }) => {
    const res = await request.post("/api/cart/quote", {
      data: { items: [{ variantId: s.product.variantId, quantity: 1, unitPrice: 1 }, { variantId: "00000000-0000-4000-8000-000000000000", quantity: 1 }] },
    });
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { ok: boolean; data: { subtotal: number; lines: { status: string }[] } };
    expect(body.ok).toBe(true);
    expect(body.data.subtotal).toBe(s.product.price);
    expect(body.data.lines.map((l) => l.status)).toContain("unavailable");

    const bad = await request.post("/api/cart/quote", { data: "not json", headers: { "Content-Type": "application/json" } });
    expect(bad.status()).toBe(400);
    void page;
  });
});
