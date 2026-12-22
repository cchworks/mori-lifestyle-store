import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { renderWithProviders as render } from "@/test/render";
import { useWishlistViewer } from "./viewer";

const push = vi.hoisted(() => vi.fn());
const setItem = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
vi.mock("./actions", () => ({ setWishlistItemAction: setItem, savePendingWishlistAction: vi.fn() }));

const { WishlistButton } = await import("./wishlist-button");

const P1 = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";
/** What the database holds; GET /api/wishlist answers from it. */
let serverIds: string[] = [];

beforeEach(() => {
  push.mockReset();
  setItem.mockReset();
  localStorage.clear();
  useToastStore.setState({ toasts: [] });
  serverIds = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ ok: true, data: { productIds: serverIds } })),
  );
});

describe("WishlistButton", () => {
  it("sends a signed-out visitor to login and remembers the product for after", async () => {
    useWishlistViewer.setState({ userId: null });
    const user = userEvent.setup();
    render(<WishlistButton productId={P1} productName="櫻花晨光馬克杯" />);
    await user.click(screen.getByRole("button", { name: "將「櫻花晨光馬克杯」加入我的收藏" }));
    expect(push).toHaveBeenCalledWith("/login");
    expect(JSON.parse(localStorage.getItem("mori-wishlist-pending") ?? "[]")).toEqual([P1]);
    expect(setItem).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("saves to the account when signed in and flips to the remove label", async () => {
    useWishlistViewer.setState({ userId: "user-a" });
    setItem.mockImplementation(async ({ productId, saved }: { productId: string; saved: boolean }) => {
      serverIds = saved ? [productId] : [];
      return { ok: true, data: { productId, saved } };
    });
    const user = userEvent.setup();
    render(<WishlistButton productId={P1} productName="櫻花晨光馬克杯" />);
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/wishlist", expect.anything()));
    const button = screen.getByRole("button", { name: "將「櫻花晨光馬克杯」加入我的收藏" });
    await user.click(button);
    expect(setItem).toHaveBeenCalledWith({ productId: P1, saved: true });
    await waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("true"));
    expect(button.getAttribute("aria-label")).toBe("將「櫻花晨光馬克杯」從我的收藏移除");
    expect(push).not.toHaveBeenCalled();
  });

  it("puts the heart back and explains when saving fails", async () => {
    useWishlistViewer.setState({ userId: "user-a" });
    setItem.mockResolvedValue({ ok: false, error: { code: "NOT_FOUND", message: "這件商品已經下架，無法收藏。" } });
    const user = userEvent.setup();
    render(<WishlistButton productId={P1} productName="櫻花晨光馬克杯" />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    const button = screen.getByRole("button", { name: /加入我的收藏/ });
    await user.click(button);
    expect(await screen.findByText("這件商品已經下架，無法收藏。")).toBeTruthy();
    await waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("false"));
  });
});
