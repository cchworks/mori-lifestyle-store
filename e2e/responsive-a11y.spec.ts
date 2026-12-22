import { expect, test } from "@playwright/test";
import { state as s } from "./support/state";
import { loginAndLand, main, open } from "./support/ui";

const PAGES = () => ["/", "/products", `/products/${s.product.slug}`, "/categories/healing-goods", "/search?q=杯", "/cart", "/login", "/register", "/about", "/shipping", "/faq", "/privacy"];

test.describe("RWD", () => {
  for (const width of [375, 768]) {
    test(`no horizontal scrolling at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of PAGES()) {
        await open(page, path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
      }
    });
  }

  test("member and admin pages fit a 375px screen", async ({ page }) => {
    const check = async (paths: string[]) => {
      for (const path of paths) {
        await open(page, path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
      }
    };
    await page.setViewportSize({ width: 375, height: 812 });
    await loginAndLand(page, s.customerA.email, s.password);
    await check(["/account", "/account/orders", "/account/wishlist", "/checkout"]);
    await page.context().clearCookies();
    await loginAndLand(page, s.admin.email, s.password);
    await check(["/admin", "/admin/products", "/admin/orders", "/admin/coupons", "/admin/users", "/admin/inventory"]);
  });

  test("the mobile menu opens, lists the shop links and closes with Escape", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, "/");
    await page.getByRole("button", { name: "開啟選單" }).click();
    const menu = page.getByRole("dialog");
    await expect(menu.getByRole("link", { name: "我的收藏" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });
});

test.describe("Accessibility smoke", () => {
  test("every page has one h1, a language, alt text on images and names on controls", async ({ page }) => {
    for (const path of PAGES()) {
      await open(page, path);
      const report = await page.evaluate(() => {
        const visible = (el: Element) => {
          const r = (el as HTMLElement).getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
        };
        const name = (el: Element) =>
          (el.getAttribute("aria-label") ?? "").trim() ||
          (el.getAttribute("aria-labelledby") ? "labelled" : "") ||
          (el.textContent ?? "").trim() ||
          (el.querySelector("img[alt]:not([alt=''])") ? "img" : "") ||
          (el.getAttribute("title") ?? "").trim();
        const root = [...document.querySelectorAll("main")].find(visible) ?? document.body;
        return {
          lang: document.documentElement.lang,
          h1: [...root.querySelectorAll("h1")].filter(visible).length,
          imgsWithoutAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
          unnamed: [...document.querySelectorAll("button, a[href], [role=button], [role=checkbox]")]
            .filter((el) => visible(el) && el.getAttribute("aria-hidden") !== "true" && !el.closest("[aria-hidden=true]") && !name(el))
            .map((el) => el.outerHTML.slice(0, 80)),
          inputsWithoutLabel: [...document.querySelectorAll("input:not([type=hidden]), select, textarea")]
            .filter((el) => visible(el) && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby") && !(el.id && document.querySelector(`label[for="${el.id}"]`)) && !el.closest("label"))
            .map((el) => el.outerHTML.slice(0, 80)),
        };
      });
      expect(report.lang, path).toBe("zh-Hant-TW");
      expect(report.h1, `${path}: number of h1`).toBe(1);
      expect(report.imgsWithoutAlt, `${path}: images without alt`).toBe(0);
      expect(report.unnamed, `${path}: controls without an accessible name`).toEqual([]);
      expect(report.inputsWithoutLabel, `${path}: inputs without a label`).toEqual([]);
    }
  });

  test("keyboard users can skip to the content", async ({ page }) => {
    await open(page, "/products");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "跳到主要內容" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(main(page)).toBeFocused();
  });
});
