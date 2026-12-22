import { expect, test, type Page } from "@playwright/test";
import { main, open } from "./support/ui";

/** Current prices of the cards on the page, in order. */
async function cardPrices(page: Page) {
  const texts = await main(page).locator("article p.tabular-nums > span:first-child").allTextContents();
  return texts.map((s) => Number((s.match(/NT\$\s*([\d,]+)/)?.[1] ?? "").replace(/,/g, "")));
}

const resultCount = (page: Page) => main(page).getByText(/^共 \d+ 件商品$/);
const countOf = async (page: Page) => Number((await resultCount(page).textContent())?.match(/\d+/)?.[0]);

test.describe("商品搜尋及篩選", () => {
  test("search finds products by keyword and explains an empty result", async ({ page }) => {
    await open(page, "/search?q=馬克杯");
    await expect(main(page).getByRole("heading", { name: "「馬克杯」的搜尋結果" })).toBeVisible();
    const names = await main(page).locator("article h3").allTextContents();
    expect(names.length).toBeGreaterThan(0);
    // Title matches rank first; category / description matches (e.g. 馬克杯・餐具) follow.
    expect(names[0]).toMatch(/馬克杯/);
    expect(names).toContain("櫻花晨光馬克杯");

    await open(page, "/search?q=不存在的商品zzz");
    await expect(main(page).getByRole("heading", { name: "找不到「不存在的商品zzz」相關商品" })).toBeVisible();
  });

  test("header search submits to the search page", async ({ page }) => {
    await open(page, "/");
    const box = page.getByRole("search").getByRole("searchbox").first();
    await box.fill("蠟燭");
    await box.press("Enter");
    await page.waitForURL(/\/search\?q=/);
    await expect(main(page).getByRole("heading", { name: "「蠟燭」的搜尋結果" })).toBeVisible();
  });

  test("category, price and in-stock filters narrow the list and live in the URL", async ({ page }) => {
    await open(page, "/products");
    const total = await countOf(page);
    expect(total).toBeGreaterThan(1);

    await main(page).locator("aside").getByRole("link", { name: /香氛・蠟燭/ }).click();
    await page.waitForURL(/category=scents/);
    const inCategory = await countOf(page);
    expect(inCategory).toBeLessThan(total);
    await expect(main(page).getByRole("link", { name: "移除篩選條件：香氛・蠟燭" })).toBeVisible();

    await main(page).locator("aside").getByRole("link", { name: "NT$ 300–599" }).click();
    await page.waitForURL(/price=300-600/);
    const prices = await cardPrices(page);
    // A card shows the lowest variant price; the filter matches any variant in the range.
    for (const p of prices) expect(p).toBeLessThan(600);

    const inStock = main(page).locator("aside").getByRole("checkbox", { name: /只看現貨/ });
    await expect(inStock).toHaveAttribute("aria-checked", "false");
    await inStock.click();
    await page.waitForURL(/inStock=1/);
    await expect(main(page).locator("aside").getByRole("checkbox", { name: /只看現貨/ })).toHaveAttribute("aria-checked", "true");
    await expect(main(page).getByText("暫時缺貨", { exact: true })).toHaveCount(0);

    await main(page).getByRole("link", { name: "清除篩選條件" }).first().click();
    await page.waitForURL((url) => !url.search.includes("category"));
    expect(await countOf(page)).toBe(total);
  });

  test("sorting by price orders the cards and pagination moves through pages", async ({ page }) => {
    await open(page, "/products?sort=price-asc");
    const asc = await cardPrices(page);
    expect(asc.length).toBeGreaterThan(1);
    expect([...asc].sort((a, b) => a - b)).toEqual(asc);

    await open(page, "/products?sort=price-desc");
    const desc = await cardPrices(page);
    expect([...desc].sort((a, b) => b - a)).toEqual(desc);

    await open(page, "/products");
    const next = main(page).getByRole("link", { name: "下一頁" });
    if ((await countOf(page)) > 12) {
      await next.click();
      await page.waitForURL(/page=2/);
      await expect(main(page).getByText(/^第 2 \/ \d+ 頁$/)).toBeVisible();
    }
  });

  test("invalid query values fall back to defaults instead of failing", async ({ page }) => {
    const res = await open(page, "/products?page=-1&sort=hack&price=free");
    expect(res?.status()).toBe(200);
    await expect(resultCount(page)).toBeVisible();
  });

  test("unknown product and category slugs return a real 404", async ({ page }) => {
    expect((await page.goto("/products/no-such-product-zz"))?.status()).toBe(404);
    expect((await page.goto("/categories/no-such-category-zz"))?.status()).toBe(404);
    await expect(main(page).getByRole("heading", { name: "Moko 在森林裡迷路了" })).toBeVisible();
  });
});
