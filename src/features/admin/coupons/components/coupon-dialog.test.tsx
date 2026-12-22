import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render } from "@/test/render";
import type { AdminCoupon } from "../types";

const saveCouponAction = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("../actions", () => ({ saveCouponAction, setCouponActiveAction: vi.fn(), deleteCouponAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const { NewCouponButton, CouponRowActions } = await import("./coupon-row-actions");

const used: AdminCoupon = {
  id: "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b",
  code: "WELCOME10",
  description: "新會員",
  discountType: "percentage",
  discountValue: 10,
  maxDiscount: 200,
  minSubtotal: 0,
  usageLimit: null,
  usageCount: 4,
  perUserLimit: 1,
  startsAt: null,
  endsAt: "2027-04-30T15:59:59+00:00",
  isActive: true,
  orderCount: 4,
};

beforeEach(() => {
  saveCouponAction.mockReset();
  router.refresh.mockReset();
});

describe("coupon form", () => {
  it("validates, then sends the raw input", async () => {
    const user = userEvent.setup();
    saveCouponAction.mockResolvedValue({ ok: true, data: { id: used.id } });
    render(<NewCouponButton />);
    await user.click(screen.getByRole("button", { name: "新增優惠券" }));
    await user.click(screen.getByRole("button", { name: "建立優惠券" }));
    expect(await screen.findByText("優惠碼需為 3–30 字的英文、數字、- 或 _")).toBeTruthy();
    expect(saveCouponAction).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/^優惠碼/), "summer");
    await user.type(screen.getByLabelText(/^折扣百分比/), "15");
    await user.click(screen.getByRole("button", { name: "建立優惠券" }));
    expect(saveCouponAction).toHaveBeenCalledWith(null, expect.objectContaining({ code: "summer", discountValue: "15", discountType: "percentage" }));
    expect(await screen.findByText("優惠券已建立")).toBeTruthy();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("hides the cap for fixed amounts", async () => {
    const user = userEvent.setup();
    render(<NewCouponButton />);
    await user.click(screen.getByRole("button", { name: "新增優惠券" }));
    expect(screen.getByLabelText(/^最高折抵/)).toBeTruthy();
    await user.selectOptions(screen.getByLabelText("折扣方式"), "fixed_amount");
    expect(screen.queryByLabelText(/^最高折抵/)).toBeNull();
    expect(screen.getByLabelText(/^折抵金額/)).toBeTruthy();
  });

  it("locks the code of a used coupon and shows the end time in Taipei time", async () => {
    const user = userEvent.setup();
    render(<CouponRowActions coupon={used} />);
    await user.click(screen.getByRole("button", { name: /編輯/ }));
    expect(screen.getByLabelText(/^優惠碼/)).toHaveProperty("readOnly", true);
    expect(screen.getByText("已有訂單使用過，代碼無法修改。")).toBeTruthy();
    expect(screen.getByLabelText(/^結束時間/)).toHaveProperty("value", "2027-04-30T23:59");
  });
});
