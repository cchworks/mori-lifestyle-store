import { expect, test } from "@playwright/test";
import { state as s } from "./support/state";
import { signedInClient } from "./support/supabase";
import { loginAndLand, main, open } from "./support/ui";


test.describe("非管理員禁止進入 Admin", () => {
  test("signed-out visitors get a 404 for every admin page", async ({ page }) => {
    for (const path of ["/admin", "/admin/products", "/admin/orders", "/admin/users"]) {
      expect((await page.goto(path))?.status(), path).toBe(404);
    }
  });

  test("customers get a 404 and see no back-office link", async ({ page }) => {
    await loginAndLand(page, s.customerA.email, s.password);
    for (const path of ["/admin", "/admin/products/new", "/admin/coupons", "/admin/users"]) {
      expect((await page.goto(path))?.status(), path).toBe(404);
    }
    await open(page, "/");
    await expect(page.getByRole("link", { name: "後台管理" })).toHaveCount(0);
  });

  test("admins get in, and the header shows the back-office link", async ({ page }) => {
    await loginAndLand(page, s.admin.email, s.password);
    await expect(page.getByRole("link", { name: "後台管理" })).toBeVisible();
    expect((await open(page, "/admin"))?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "營運總覽" })).toBeVisible();
  });

  test("the database refuses admin functions to customers", async () => {
    const a = await signedInClient(s.customerA.email, s.password);
    const calls = await Promise.all([
      a.rpc("admin_list_users", {}),
      a.rpc("admin_update_order_status", { p_order_id: s.otherOrder.id, p_status: "cancelled" }),
      a.rpc("admin_set_user_role", { p_user_id: s.customerA.id, p_role: "admin" }),
      a.rpc("admin_delete_product", { p_product_id: s.product.id }),
    ]);
    for (const c of calls) expect(c.error?.message).toBe("MORI_FORBIDDEN");
    // Role cannot be self-promoted through the profiles table either.
    const self = await a.from("profiles").update({ role: "admin" } as never).eq("id", s.customerA.id).select("role");
    expect(self.error ?? (self.data?.[0] as { role?: string } | undefined)?.role).not.toBe("admin");
  });
});

test.describe("使用者不能讀取其他人的訂單", () => {
  test("pages show 'not found' for another member's order", async ({ page }) => {
    await loginAndLand(page, s.customerA.email, s.password);
    await open(page, `/account/orders/${s.otherOrder.number}`);
    await expect(main(page).getByText("找不到這筆訂單").first()).toBeVisible();
    await open(page, `/checkout/pay/${s.otherOrder.number}`);
    await expect(main(page).getByText("找不到這筆訂單").first()).toBeVisible();
    await expect(main(page).getByRole("button", { name: "模擬付款成功" })).toHaveCount(0);
  });

  test("RLS returns nothing and the order functions refuse another member's order", async () => {
    const a = await signedInClient(s.customerA.email, s.password);
    expect((await a.from("orders").select("id").eq("id", s.otherOrder.id)).data).toEqual([]);
    expect((await a.from("orders").select("id").eq("user_id", s.customerB.id)).data).toEqual([]);
    expect((await a.from("order_items").select("id").eq("order_id", s.otherOrder.id)).data).toEqual([]);
    expect((await a.from("order_status_history").select("id").eq("order_id", s.otherOrder.id)).data).toEqual([]);
    expect((await a.rpc("pay_order_simulated", { p_order_id: s.otherOrder.id, p_succeed: true })).error?.message).toBe("MORI_ORDER_NOT_FOUND");
    expect((await a.rpc("cancel_order", { p_order_id: s.otherOrder.id })).error?.message).toBe("MORI_ORDER_NOT_FOUND");

    // The owner can still see it (the order is real, not just missing).
    const b = await signedInClient(s.customerB.email, s.password);
    expect((await b.from("orders").select("status").eq("id", s.otherOrder.id)).data).toEqual([{ status: "pending_payment" }]);
  });
});
