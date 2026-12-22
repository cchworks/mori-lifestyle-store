import { expect, test, type Page } from "@playwright/test";
import { state as s } from "./support/state";
import { serviceClient } from "./support/supabase";
import { loginAndLand, main, open, toast } from "./support/ui";

const slug = () => `e2e-${s.tag}-mug`;
const name = () => `E2E 測試杯 ${s.tag}`;

async function storefront(page: Page) {
  const res = await page.goto(`/products/${slug()}`, { waitUntil: "load" });
  return { status: res?.status() ?? 0, html: await page.content() };
}

test.describe("管理員商品 CRUD", () => {
  test("admin creates, publishes, edits and deletes a product; the storefront follows", async ({ page, context }) => {
    await loginAndLand(page, s.admin.email, s.password);

    await open(page, "/admin/products/new");
    await page.getByRole("button", { name: "建立商品" }).click();
    await expect(page.getByText("請輸入商品名稱")).toBeVisible();

    await page.getByLabel(/^商品名稱/).fill(name());
    await page.getByLabel(/^網址代稱/).fill(slug());
    const v1 = page.getByRole("group", { name: "第 1 個規格" });
    await v1.getByLabel(/^SKU/).fill(`e2e-${s.tag}-a`); // stored upper-cased
    await v1.getByLabel(/^售價/).fill("520");
    await v1.getByLabel(/庫存/).fill("6");
    await page.getByRole("button", { name: "建立商品" }).click();
    await page.waitForURL(/\/admin\/products\/[0-9a-f-]{36}$/);
    await expect(toast(page, "商品已建立")).toBeVisible();

    // Draft: not in the shop yet.
    const shop = await context.newPage();
    expect((await storefront(shop)).html).not.toContain(name());

    await page.getByRole("button", { name: /的更多操作$/ }).click();
    await page.getByRole("menuitem", { name: "上架" }).click();
    await expect(toast(page, "商品已設為「上架中」")).toBeVisible();
    await expect.poll(async () => (await storefront(shop)).html.includes(name()), { timeout: 30_000 }).toBe(true);
    await expect(main(shop).getByText("NT$ 520").first()).toBeVisible();

    // Edit the price.
    await page.getByRole("group", { name: "第 1 個規格" }).getByLabel(/^售價/).fill("480");
    await page.getByRole("button", { name: "儲存商品" }).click();
    await expect(toast(page, "商品已儲存")).toBeVisible();
    await expect.poll(async () => (await storefront(shop)).html.includes("NT$ 480"), { timeout: 30_000 }).toBe(true);
    const row = await serviceClient().from("product_variants").select("price, stock_quantity").eq("sku", `E2E-${s.tag.toUpperCase()}-A`).single();
    expect(row.data).toEqual({ price: 480, stock_quantity: 6 });

    // Delete.
    await page.getByRole("button", { name: /的更多操作$/ }).click();
    await page.getByRole("menuitem", { name: "刪除" }).click();
    await page.getByRole("button", { name: "永久刪除" }).click();
    await page.waitForURL("**/admin/products");
    await expect(toast(page, "商品已刪除")).toBeVisible();
    await expect.poll(async () => (await storefront(shop)).html.includes(name()), { timeout: 30_000 }).toBe(false);
    expect((await serviceClient().from("products").select("id").eq("slug", slug())).data).toEqual([]);
  });
});
