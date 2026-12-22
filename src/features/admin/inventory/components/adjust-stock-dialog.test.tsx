import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render } from "@/test/render";

const adjustStockAction = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../actions", () => ({ adjustStockAction }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const { AdjustStockButton } = await import("./adjust-stock-dialog");
const V = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

beforeEach(() => {
  adjustStockAction.mockReset();
  router.refresh.mockReset();
});

describe("AdjustStockButton", () => {
  it("previews the new stock and sends the raw input", async () => {
    const user = userEvent.setup();
    adjustStockAction.mockResolvedValue({ ok: true, data: { stock: 2 } });
    render(<AdjustStockButton variantId={V} sku="MUG-1" label="櫻花馬克杯" stock={6} />);

    await user.click(screen.getByRole("button", { name: /調整庫存/ }));
    await user.click(screen.getByRole("radio", { name: "報損" }));
    await user.type(screen.getByLabelText(/^數量/), "4");
    expect(screen.getByText("庫存：6 → 2")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "確認調整" }));
    expect(adjustStockAction).toHaveBeenCalledWith({ variantId: V, reason: "damaged", quantity: "4", note: "" });
    expect(await screen.findByText("MUG-1 庫存已更新為 2 件")).toBeTruthy();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("shows a stock count label and the server error on the field", async () => {
    const user = userEvent.setup();
    adjustStockAction.mockResolvedValue({ ok: false, error: { code: "NO_CHANGE", message: "盤點數量與目前庫存相同，沒有需要調整的地方。", fieldErrors: { quantity: ["盤點數量與目前庫存相同，沒有需要調整的地方。"] } } });
    render(<AdjustStockButton variantId={V} sku="MUG-1" label="櫻花馬克杯" stock={6} />);

    await user.click(screen.getByRole("button", { name: /調整庫存/ }));
    await user.click(screen.getByRole("radio", { name: "盤點" }));
    await user.type(screen.getByLabelText(/^盤點後的庫存/), "6");
    await user.click(screen.getByRole("button", { name: "確認調整" }));

    expect(await screen.findByLabelText(/^盤點後的庫存/)).toHaveProperty("ariaInvalid", "true");
    expect(router.refresh).not.toHaveBeenCalled();
  });
});
