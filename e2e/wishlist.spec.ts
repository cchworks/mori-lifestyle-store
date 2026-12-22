import { expect, test } from "@playwright/test";
import { state as s } from "./support/state";
import { signedInClient } from "./support/supabase";
import { main, open, toast } from "./support/ui";

const saveLabel = () => `將「${s.product.name}」加入我的收藏`;
const removeLabel = () => `將「${s.product.name}」從我的收藏移除`;

test.describe("商品收藏", () => {
  test("signed-out heart → login → saved to the account → listed → removed", async ({ page }) => {
    await open(page, `/products/${s.product.slug}`);
    await main(page).getByRole("button", { name: saveLabel() }).first().click();
    await page.waitForURL(/\/login\?next=/);

    const m = main(page);
    await m.getByLabel(/電子信箱/).fill(s.customerA.email);
    await m.getByLabel(/^密碼/).fill(s.password);
    await m.getByRole("button", { name: "登入", exact: true }).click();

    // Back on the product page, the pending save is completed.
    await page.waitForURL(`**/products/${s.product.slug}`);
    await expect(toast(page, "已加入我的收藏")).toBeVisible();
    await expect(main(page).getByRole("button", { name: removeLabel() }).first()).toHaveAttribute("aria-pressed", "true");

    // Stored in the database for this member only (RLS).
    const a = await signedInClient(s.customerA.email, s.password);
    const b = await signedInClient(s.customerB.email, s.password);
    expect((await a.from("wishlist_items").select("product_id")).data).toEqual([{ product_id: s.product.id }]);
    expect((await b.from("wishlist_items").select("product_id")).data).toEqual([]);
    const sneaky = await b.from("wishlist_items").insert({ user_id: s.customerA.id, product_id: s.product.id });
    expect(sneaky.error).not.toBeNull();

    await page.getByRole("link", { name: "我的收藏" }).first().click();
    await page.waitForURL("**/account/wishlist");
    await expect(main(page).getByText("共收藏 1 件商品")).toBeVisible();
    await expect(main(page).getByRole("link", { name: s.product.name })).toBeVisible();

    await main(page).getByRole("button", { name: removeLabel() }).click();
    await expect(main(page).getByRole("heading", { name: "還沒有收藏任何商品" })).toBeVisible();
    await expect.poll(async () => (await a.from("wishlist_items").select("product_id")).data?.length).toBe(0);
  });

  test("another member's hearts never show after switching accounts", async ({ page }) => {
    const a = await signedInClient(s.customerA.email, s.password);
    await a.from("wishlist_items").insert({ user_id: s.customerA.id, product_id: s.product.id });

    await open(page, "/login");
    const m = main(page);
    await m.getByLabel(/電子信箱/).fill(s.customerB.email);
    await m.getByLabel(/^密碼/).fill(s.password);
    await m.getByRole("button", { name: "登入", exact: true }).click();
    await page.waitForURL("**/account");
    await open(page, `/products/${s.product.slug}`);
    await expect(main(page).getByRole("button", { name: saveLabel() }).first()).toHaveAttribute("aria-pressed", "false");

    await a.from("wishlist_items").delete().eq("product_id", s.product.id);
  });
});
