import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { useCartStore } from "@/features/cart";
import { renderWithProviders as render } from "@/test/render";
import type { CheckoutQuote } from "../types";

const placeOrderAction = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
vi.mock("../actions", () => ({ placeOrderAction, saveAddressAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn() }) }));

const { CheckoutView } = await import("./checkout-view");

const V1 = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
const ADDR = "0b7e3c4d-1a2b-4c3d-9e8f-112233445566";
const address = { id: ADDR, recipientName: "花子", phone: "0912345678", postalCode: "106", city: "臺北市", district: "大安區", addressLine: "森林路 1 號", isDefault: true };

/** Stand-in for quote_checkout: a 680 mug, 10% off with WELCOME10, shipping by method. */
function fakeQuote(body: { items: { quantity: number }[]; shippingMethod: CheckoutQuote["shippingMethod"]; couponCode?: string }): CheckoutQuote {
  const qty = body.items[0]?.quantity ?? 1;
  const subtotal = 680 * qty;
  const valid = body.couponCode === "WELCOME10";
  const discount = valid ? Math.round(subtotal * 0.1) : 0;
  const shippingFee = subtotal - discount >= 1200 ? 0 : body.shippingMethod === "home_delivery" ? 80 : 60;
  return {
    lines: [{ variantId: V1, status: "ok", quantity: qty, unitPrice: 680, compareAtPrice: null, stock: 9, lineTotal: subtotal, product: { slug: "mug", name: "櫻花馬克杯", variantName: null, tint: "sakura", art: { kind: "mug", tone: "sakura" } } }],
    subtotal,
    discountTotal: discount,
    shippingFee,
    total: subtotal - discount + shippingFee,
    freeShippingThreshold: 1200,
    shippingMethod: body.shippingMethod,
    coupon: body.couponCode ? { code: body.couponCode, applied: valid, message: valid ? null : "找不到這個優惠碼，請確認是否輸入正確。" } : null,
    canPlace: !body.couponCode || valid,
  };
}

const fetchMock = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) =>
  Response.json({ ok: true, data: fakeQuote(JSON.parse(String(init?.body))) }),
);
const summary = () => within(screen.getByRole("region", { name: "訂單明細" }));
const lastBody = () => JSON.parse(String(fetchMock.mock.calls.at(-1)?.[1]?.body));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
  placeOrderAction.mockReset();
  push.mockReset();
  useToastStore.setState({ toasts: [] });
  useCartStore.setState({ items: [{ variantId: V1, quantity: 1 }], hydrated: true });
});
afterEach(() => vi.unstubAllGlobals());

describe("CheckoutView", () => {
  it("shows Moko's empty state without a cart", () => {
    useCartStore.setState({ items: [], hydrated: true });
    render(<CheckoutView addresses={[]} contact={{ name: "", phone: "" }} />);
    expect(screen.getByText("購物車裡還沒有商品")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows database totals and re-quotes when the shipping method changes", async () => {
    render(<CheckoutView addresses={[address]} contact={{ name: "花子", phone: "0912345678" }} />);
    expect(await screen.findByText("NT$ 760")).toBeTruthy(); // 680 + 80
    expect(lastBody()).toEqual({ items: [{ variantId: V1, quantity: 1 }], shippingMethod: "home_delivery" });

    await userEvent.click(screen.getByRole("radio", { name: /超商取貨/ }));
    await waitFor(() => expect(summary().getByText("NT$ 740")).toBeTruthy()); // 680 + 60
    expect(lastBody().shippingMethod).toBe("convenience_store");
  });

  it("applies a coupon through the quote and explains a bad one", async () => {
    render(<CheckoutView addresses={[address]} contact={{ name: "花子", phone: "0912345678" }} />);
    await screen.findByText("NT$ 760");

    await userEvent.type(screen.getByLabelText("優惠碼"), "nope1");
    await userEvent.click(screen.getByRole("button", { name: "套用" }));
    expect(await screen.findByText("找不到這個優惠碼，請確認是否輸入正確。")).toBeTruthy();
    expect(summary().getByRole("button", { name: "確認下單" })).toHaveProperty("disabled", true);

    await userEvent.clear(screen.getByLabelText("優惠碼"));
    await userEvent.type(screen.getByLabelText("優惠碼"), "welcome10");
    await userEvent.click(screen.getByRole("button", { name: "套用" }));
    expect(await screen.findByText("已套用優惠碼 WELCOME10")).toBeTruthy();
    expect(summary().getByText("− NT$ 68")).toBeTruthy();
  });

  it("validates pickup details before calling the server", async () => {
    render(<CheckoutView addresses={[]} contact={{ name: "", phone: "" }} />);
    await screen.findByText("NT$ 760");
    await userEvent.click(screen.getByRole("radio", { name: /超商取貨/ }));
    await waitFor(() => expect(summary().getByText("NT$ 740")).toBeTruthy());
    await userEvent.click(summary().getByRole("button", { name: "確認下單" }));

    expect(await screen.findByText("請輸入取貨門市")).toBeTruthy();
    expect(screen.getByText("請輸入收件人姓名")).toBeTruthy();
    expect(placeOrderAction).not.toHaveBeenCalled();
  });

  it("places the order with the selected address and goes to payment", async () => {
    placeOrderAction.mockResolvedValue({ ok: true, data: { orderId: "o", orderNumber: "MORI-20261222-ABC123", total: 760 } });
    render(<CheckoutView addresses={[address]} contact={{ name: "花子", phone: "0912345678" }} />);
    await screen.findByText("NT$ 760");
    await userEvent.click(summary().getByRole("button", { name: "確認下單" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/checkout/pay/MORI-20261222-ABC123"));
    expect(placeOrderAction).toHaveBeenCalledWith(
      expect.objectContaining({ shippingMethod: "home_delivery", addressId: ADDR, items: [{ variantId: V1, quantity: 1 }] }),
    );
    expect(placeOrderAction.mock.calls[0]?.[0]).not.toHaveProperty("total");
  });

  it("shows the server's out-of-stock answer", async () => {
    placeOrderAction.mockResolvedValue({ ok: false, error: { code: "OUT_OF_STOCK", message: "有商品剛剛被買走了，請回購物車確認數量。" } });
    render(<CheckoutView addresses={[address]} contact={{ name: "花子", phone: "0912345678" }} />);
    await screen.findByText("NT$ 760");
    await userEvent.click(summary().getByRole("button", { name: "確認下單" }));
    expect(await screen.findByText("有商品剛剛被買走了，請回購物車確認數量。")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });
});
