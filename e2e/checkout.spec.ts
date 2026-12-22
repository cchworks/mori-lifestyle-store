import { expect, test } from "@playwright/test";
import { state as s } from "./support/state";
import { signedInClient } from "./support/supabase";
import { loginAndLand, main, open, toast } from "./support/ui";


test.describe("結帳流程與訂單建立", () => {
  test("member checks out with store pickup, pays (simulated) and sees the order", async ({ page }) => {
    await loginAndLand(page, s.customerA.email, s.password);

    await open(page, `/products/${s.product.slug}`);
    await main(page).getByRole("button", { name: "加入購物車", exact: true }).click();
    await expect(toast(page, "已加入購物車！")).toBeVisible();

    await open(page, "/cart");
    await main(page).getByRole("link", { name: "前往結帳" }).click();
    await page.waitForURL("**/checkout");
    const summary = main(page).getByRole("region", { name: "訂單明細" });
    await expect(summary).toBeVisible();

    await main(page).getByRole("radio", { name: /超商取貨/ }).check();
    await main(page).getByLabel(/^收件人姓名/).fill("測試小花");
    await main(page).getByLabel(/^聯絡電話/).fill("0912-345-678");
    await main(page).getByLabel(/^取貨門市/).fill("E2E 測試門市");

    // Total = price + NT$ 60 pickup fee below the free-shipping threshold (computed in Postgres).
    const expected = s.product.price >= 1200 ? s.product.price : s.product.price + 60;
    await expect(summary.getByText(`NT$ ${expected.toLocaleString("en-US")}`).last()).toBeVisible();

    await main(page).getByRole("button", { name: "確認下單" }).click();
    await page.waitForURL(/\/checkout\/pay\/MORI-\d{8}-[A-Z0-9]+$/);
    const orderNumber = page.url().split("/").pop() ?? "";

    await main(page).getByRole("button", { name: "模擬付款成功" }).click();
    await expect(main(page).getByText("付款成功！我們會盡快為你出貨。")).toBeVisible();
    await expect(main(page).getByText("已付款").first()).toBeVisible();

    // The order is in the database, paid, with the server-computed total.
    const a = await signedInClient(s.customerA.email, s.password);
    const row = await a.from("orders").select("status, total, shipping_method").eq("order_number", orderNumber).single();
    expect(row.data).toEqual({ status: "paid", total: expected, shipping_method: "convenience_store" });

    await open(page, "/account/orders");
    await expect(main(page).getByText(orderNumber)).toBeVisible();

    // Purchased lines leave the browser cart.
    const items = await page.evaluate(() => (JSON.parse(localStorage.getItem("mori-guest-cart") ?? "{}") as { state?: { items: unknown[] } }).state?.items ?? []);
    expect(items).toEqual([]);
  });

  test("checkout needs a signed-in member", async ({ page, request }) => {
    await open(page, "/checkout");
    await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/);
    const quote = await request.post("/api/checkout/quote", { data: { items: [{ variantId: s.product.variantId, quantity: 1 }], shippingMethod: "home_delivery" } });
    expect(quote.status()).toBe(401);
  });
});
