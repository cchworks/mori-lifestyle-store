import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render } from "@/test/render";

const updateOrderStatusAction = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../actions", () => ({ updateOrderStatusAction }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const { OrderStatusActions } = await import("./order-status-actions");
const ID = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
const NO = "MORI-20261222-ABC123";
const ACTIONS = /^(開始處理|出貨|標記為已送達|退款|取消訂單)$/;

beforeEach(() => {
  updateOrderStatusAction.mockReset();
  router.refresh.mockReset();
});

describe("OrderStatusActions", () => {
  it("offers only the legal moves and needs a tracking number to ship", async () => {
    const user = userEvent.setup();
    updateOrderStatusAction.mockResolvedValue({ ok: true, data: { status: "shipped" } });
    render(<OrderStatusActions orderId={ID} orderNumber={NO} status="processing" />);

    expect(screen.getAllByRole("button", { name: ACTIONS }).map((b) => b.textContent)).toEqual(["出貨", "退款"]);
    await user.click(screen.getByRole("button", { name: "出貨" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(`${NO}・狀態：處理中 → 已出貨`)).toBeTruthy();

    await user.click(within(dialog).getByRole("button", { name: "出貨" }));
    expect(await within(dialog).findByText("請填寫物流單號")).toBeTruthy();
    expect(updateOrderStatusAction).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText(/^物流單號/), "tw123");
    await user.click(within(dialog).getByRole("button", { name: "出貨" }));
    expect(updateOrderStatusAction).toHaveBeenCalledWith({ orderId: ID, status: "shipped", note: "", tracking: "tw123" });
    expect(await screen.findByText(`訂單 ${NO} 已更新為「已出貨」`)).toBeTruthy();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("warns that a refund after delivery does not restock", async () => {
    const user = userEvent.setup();
    render(<OrderStatusActions orderId={ID} orderNumber={NO} status="delivered" />);
    await user.click(screen.getByRole("button", { name: "退款" }));
    expect(screen.getByText(/庫存不會自動回補/)).toBeTruthy();
    expect(screen.queryByLabelText(/^物流單號/)).toBeNull();
  });

  it("refreshes when the status changed elsewhere", async () => {
    const user = userEvent.setup();
    updateOrderStatusAction.mockResolvedValue({ ok: false, error: { code: "INVALID_TRANSITION", message: "這筆訂單的狀態已經變更，請重新整理後再試一次。" } });
    render(<OrderStatusActions orderId={ID} orderNumber={NO} status="paid" />);
    await user.click(screen.getByRole("button", { name: "開始處理" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "開始處理" }));
    expect(await screen.findAllByText("這筆訂單的狀態已經變更，請重新整理後再試一次。")).not.toHaveLength(0);
    expect(router.refresh).toHaveBeenCalled();
  });

  it("shows no actions for closed orders", () => {
    render(<OrderStatusActions orderId={ID} orderNumber={NO} status="refunded" />);
    expect(screen.queryByRole("button", { name: ACTIONS })).toBeNull();
    expect(screen.getByText("這筆訂單已結案，無法再變更狀態。")).toBeTruthy();
  });
});
