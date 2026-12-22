import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/cart/quote/route";
import { useToastStore } from "@/components/ui/toast";
import { renderWithProviders as render } from "@/test/render";
import { useCartStore } from "../store";
import type { CartItem } from "../types";
import { CartPageView } from "./cart-page-view";

/** `fetch` is answered by the real Route Handler, so prices come from the server code path. */
const serverFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) =>
  POST(new Request("http://localhost/api/cart/quote", { method: "POST", body: init?.body as string })),
);

function seed(items: CartItem[], hydrated = true) {
  useCartStore.setState({ items, hydrated });
}

const summary = () => within(screen.getByRole("complementary", { name: "訂單摘要" }));

beforeEach(() => {
  vi.stubGlobal("fetch", serverFetch);
  serverFetch.mockClear();
  useToastStore.setState({ toasts: [] });
});
afterEach(() => vi.unstubAllGlobals());

describe("CartPageView", () => {
  it("shows a skeleton until the stored cart is read, then server-priced lines", async () => {
    seed([{ variantId: "p-001-v1", quantity: 1 }], false);
    render(<CartPageView />);
    expect(screen.getByText("購物車載入中…")).toBeTruthy();
    expect(serverFetch).not.toHaveBeenCalled();

    useCartStore.setState({ hydrated: true });
    expect(await screen.findByRole("link", { name: "麻糬兔兔絨毛娃娃" })).toBeTruthy();
    expect(screen.getByText("S 15cm")).toBeTruthy();
    expect(summary().getByText("NT$ 960")).toBeTruthy(); // 880 + 80 shipping (under NT$ 1,200)
    expect(summary().getByRole("link", { name: "前往結帳" })).toHaveProperty("href", expect.stringContaining("/checkout"));
  });

  it("shows Moko's empty state for an empty cart", () => {
    seed([]);
    render(<CartPageView />);
    expect(screen.getByText("購物車還空空的")).toBeTruthy();
    expect(screen.getByRole("link", { name: "開始逛逛" })).toHaveProperty("href", expect.stringContaining("/products"));
  });

  it("never trusts a tampered stored quantity: the server clamps it to stock", async () => {
    seed([{ variantId: "p-010-v1", quantity: 999 }]); // stock 3
    render(<CartPageView />);
    expect(await screen.findByText("庫存僅剩 3 件，數量已自動調整")).toBeTruthy();
    expect(summary().getByText("NT$ 530")).toBeTruthy(); // 3 × 150 + 80
  });

  it("flags sold-out and removed products and blocks checkout", async () => {
    seed([
      { variantId: "p-003-v1", quantity: 1 },
      { variantId: "p-006-v1", quantity: 1 },
      { variantId: "gone-v1", quantity: 1 },
    ]);
    render(<CartPageView />);
    expect(await screen.findByText("暫時缺貨，結帳前請先移除")).toBeTruthy();
    expect(screen.getByText("這件商品已下架，結帳前請先移除")).toBeTruthy();
    expect(summary().getByText("購物車內有缺貨或已下架的商品，請先移除再結帳。")).toBeTruthy();
    expect(summary().getByRole("button", { name: "前往結帳" })).toHaveProperty("disabled", true);
  });

  it("updates a quantity and re-prices on the server", async () => {
    const user = userEvent.setup();
    seed([{ variantId: "p-003-v1", quantity: 1 }]); // 720
    render(<CartPageView />);
    await screen.findByRole("link", { name: "森林散步大豆香氛蠟燭" });

    await user.click(screen.getByRole("button", { name: /增加「森林散步大豆香氛蠟燭」數量/ }));
    await waitFor(() => expect(useCartStore.getState().items).toEqual([{ variantId: "p-003-v1", quantity: 2 }]));
    await waitFor(() => expect(summary().getAllByText("NT$ 1,440")).toHaveLength(2)); // subtotal = total: free shipping now
    expect(summary().getAllByText("免運").length).toBeGreaterThan(0);
  });

  it("removes a line and can undo it", async () => {
    const user = userEvent.setup();
    seed([
      { variantId: "p-001-v1", quantity: 1 },
      { variantId: "p-003-v1", quantity: 1 },
    ]);
    render(<CartPageView />);
    await screen.findByRole("link", { name: "森林散步大豆香氛蠟燭" });

    await user.click(screen.getByRole("button", { name: "從購物車移除「麻糬兔兔絨毛娃娃」" }));
    expect(screen.queryByRole("link", { name: "麻糬兔兔絨毛娃娃" })).toBeNull();
    expect(useCartStore.getState().items).toEqual([{ variantId: "p-003-v1", quantity: 1 }]);

    await user.click(await screen.findByRole("button", { name: "復原" }));
    expect(useCartStore.getState().items.map((i) => i.variantId)).toEqual(["p-001-v1", "p-003-v1"]);
    expect(await screen.findByRole("link", { name: "麻糬兔兔絨毛娃娃" })).toBeTruthy();
  });

  it("shows an error with retry when the quote cannot load", async () => {
    const user = userEvent.setup();
    serverFetch.mockRejectedValueOnce(new TypeError("offline"));
    seed([{ variantId: "p-003-v1", quantity: 1 }]);
    render(<CartPageView />);

    expect(await screen.findByText("購物車暫時無法載入")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "重新載入" }));
    expect(await screen.findByRole("link", { name: "森林散步大豆香氛蠟燭" })).toBeTruthy();
  });
});
