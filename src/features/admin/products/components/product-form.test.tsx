import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render } from "@/test/render";
import { CAT } from "../test-fixtures";

const saveProductAction = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));

vi.mock("../actions", () => ({ saveProductAction }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const { ProductForm } = await import("./product-form");

const categories = [{ id: CAT, name: "杯碗餐具", isActive: true }];
const NEW_ID = "11111111-2222-4333-8444-555555555555";

beforeEach(() => {
  saveProductAction.mockReset();
  router.replace.mockReset();
  router.refresh.mockReset();
});

describe("ProductForm", () => {
  it("validates on the client before calling the server", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={null} categories={categories} />);
    await user.click(screen.getByRole("button", { name: "建立商品" }));

    expect(await screen.findByText("請輸入商品名稱")).toBeTruthy();
    expect(screen.getByText("網址代稱只能使用小寫英文、數字與 -")).toBeTruthy();
    expect(saveProductAction).not.toHaveBeenCalled();
  });

  it("sends the raw form input (re-parsed on the server) and opens the new product", async () => {
    const user = userEvent.setup();
    saveProductAction.mockResolvedValue({ ok: true, data: { id: NEW_ID } });
    render(<ProductForm product={null} categories={categories} />);

    await user.type(screen.getByLabelText(/^商品名稱/), "櫻花馬克杯");
    await user.type(screen.getByLabelText(/^網址代稱/), "sakura-mug");
    const row = within(screen.getByRole("group", { name: "第 1 個規格" }));
    await user.type(row.getByLabelText(/^SKU/), "mug-01");
    await user.type(row.getByLabelText(/^售價/), "480");
    await user.click(screen.getByRole("button", { name: "建立商品" }));

    expect(saveProductAction).toHaveBeenCalledTimes(1);
    const [id, input] = saveProductAction.mock.calls[0] as [null, { variants: { price: string; sku: string }[] }];
    expect(id).toBeNull();
    expect(input.variants[0]).toMatchObject({ price: "480", sku: "mug-01" });
    expect(router.replace).toHaveBeenCalledWith(`/admin/products/${NEW_ID}`);
    expect(await screen.findByText("商品已建立")).toBeTruthy();
  });

  it("keeps a single default variant", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={null} categories={categories} />);
    await user.click(screen.getByRole("button", { name: "新增規格" }));

    const radios = screen.getAllByRole("radio", { name: "預設" });
    expect(radios.map((r) => (r as HTMLInputElement).checked)).toEqual([true, false]);
    await user.click(radios[1] as HTMLElement);
    expect(radios.map((r) => (r as HTMLInputElement).checked)).toEqual([false, true]);
  });

  it("puts a taken slug on the slug field", async () => {
    const user = userEvent.setup();
    saveProductAction.mockResolvedValue({
      ok: false,
      error: { code: "SLUG_TAKEN", message: "這個網址代稱已被其他商品使用", fieldErrors: { slug: ["這個網址代稱已被其他商品使用"] } },
    });
    render(<ProductForm product={null} categories={categories} />);
    await user.type(screen.getByLabelText(/^商品名稱/), "櫻花馬克杯");
    await user.type(screen.getByLabelText(/^網址代稱/), "taken");
    const row = within(screen.getByRole("group", { name: "第 1 個規格" }));
    await user.type(row.getByLabelText(/^SKU/), "mug-01");
    await user.type(row.getByLabelText(/^售價/), "480");
    await user.click(screen.getByRole("button", { name: "建立商品" }));

    expect(await screen.findByLabelText(/^網址代稱/)).toHaveProperty("ariaInvalid", "true");
    expect(router.replace).not.toHaveBeenCalled();
  });
});
