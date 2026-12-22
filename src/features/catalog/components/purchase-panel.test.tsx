import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { useCartStore } from "@/features/cart/store";
import { renderWithProviders as render } from "@/test/render";
import { getProductBySlug } from "../queries";
import type { ProductDetail } from "../types";
import { PurchasePanel } from "./purchase-panel";

vi.mock("next/cache", () => ({ cacheTag: () => {}, cacheLife: () => {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }) }));

async function product(slug: string): Promise<ProductDetail> {
  const p = await getProductBySlug(slug);
  if (!p) throw new Error(`fixture ${slug} missing`);
  return p;
}

beforeEach(() => {
  useCartStore.setState({ items: [] });
  useToastStore.setState({ toasts: [] });
});

describe("PurchasePanel", () => {
  it("shows the default variant's price and stock", async () => {
    render(<PurchasePanel product={await product("mochi-bunny-plush")} />);
    expect(screen.getByText("NT$ 880")).toBeTruthy();
    expect(screen.getByText("現貨供應")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "S 15cm" })).toHaveProperty("checked", true);
  });

  it("updates price when another variant is chosen and adds that variant to the cart", async () => {
    const user = userEvent.setup();
    render(<PurchasePanel product={await product("mochi-bunny-plush")} />);

    await user.click(screen.getByRole("radio", { name: "L 35cm" }));
    expect(screen.getByText("NT$ 1,680")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /增加「麻糬兔兔絨毛娃娃」數量/ }));
    await user.click(screen.getByRole("button", { name: /加入購物車/ }));

    // Confirmed by the Server Action against live stock; the browser keeps only id + quantity.
    await waitFor(() => expect(useCartStore.getState().items).toEqual([{ variantId: "p-001-v3", quantity: 2 }]));
    expect(await screen.findByText("已加入購物車！")).toBeTruthy();
  });

  it("disables sold-out variants and preselects one in stock", async () => {
    render(<PurchasePanel product={await product("flower-field-pouch")} />);
    const soldOut = screen.getByRole("radio", { name: "櫻粉（暫時缺貨）" });
    expect(soldOut).toHaveProperty("disabled", true);
    expect(screen.getByRole("radio", { name: "藤紫" })).toHaveProperty("checked", true);
  });

  it("blocks purchase when the product is sold out", async () => {
    render(<PurchasePanel product={await product("onigiri-rice-bowl")} />);
    const button = screen.getByRole("button", { name: /暫時缺貨/ });
    expect(button).toHaveProperty("disabled", true);
    expect(screen.queryByRole("group", { name: /數量/ })).toBeNull();
  });

  it("caps quantity at the variant's stock", async () => {
    const user = userEvent.setup();
    render(<PurchasePanel product={await product("mochi-smooth-pen-set")} />); // stock 3
    const plus = screen.getByRole("button", { name: /增加/ });
    for (let i = 0; i < 5; i++) await user.click(plus);
    await user.click(screen.getByRole("button", { name: /加入購物車/ }));
    await waitFor(() => expect(useCartStore.getState().items[0]?.quantity).toBe(3));
  });

  it("counts what is already in the cart towards the limit", async () => {
    useCartStore.setState({ items: [{ variantId: "p-010-v1", quantity: 3 }] });
    render(<PurchasePanel product={await product("mochi-smooth-pen-set")} />); // stock 3
    expect(screen.getByText(/已達上限/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /加入購物車/ })).toHaveProperty("disabled", true);
  });
});
