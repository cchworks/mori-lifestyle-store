import { beforeEach, describe, expect, it } from "vitest";
import { CART_STORAGE_KEY, migrateCart, selectCount, useCartStore } from "./store";

const state = () => useCartStore.getState();

beforeEach(() => {
  useCartStore.setState({ items: [] });
  localStorage.clear();
});

describe("cart store", () => {
  it("adds, updates and removes lines by variant", () => {
    state().setItemQuantity("a", 2);
    state().setItemQuantity("b", 1);
    state().setItemQuantity("a", 5);
    expect(state().items).toEqual([
      { variantId: "a", quantity: 5 },
      { variantId: "b", quantity: 1 },
    ]);
    expect(selectCount(state())).toBe(6);

    state().setItemQuantity("a", 0);
    expect(state().items).toEqual([{ variantId: "b", quantity: 1 }]);
    state().remove("b");
    expect(state().items).toEqual([]);
  });

  it("restores a removed line at its old position (undo)", () => {
    state().setItemQuantity("a", 1);
    state().setItemQuantity("b", 2);
    state().setItemQuantity("c", 3);
    state().remove("b");
    state().restore({ variantId: "b", quantity: 2 }, 1);
    expect(state().items.map((i) => i.variantId)).toEqual(["a", "b", "c"]);
    state().restore({ variantId: "b", quantity: 2 }, 0); // already there → no duplicate
    expect(state().items).toHaveLength(3);
  });

  it("persists only ids and quantities", () => {
    state().setItemQuantity("p-001-v1", 2);
    state().setOpen(true);
    const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? "{}");
    expect(saved.state).toEqual({ items: [{ variantId: "p-001-v1", quantity: 2 }] });
  });
});

describe("migrateCart", () => {
  const uuid = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

  it("keeps id + quantity from v2 lines and drops display data", () => {
    const v2 = { lines: [{ variantId: uuid, quantity: 2, price: 1, name: "x" }, { broken: true }] };
    expect(migrateCart(v2, 2)).toEqual({ items: [{ variantId: uuid, quantity: 2 }] });
  });

  it("drops v3 mock-catalog ids, keeps database UUIDs", () => {
    const v3 = { items: [{ variantId: "p-001-v1", quantity: 1 }, { variantId: uuid, quantity: 3 }] };
    expect(migrateCart(v3, 3)).toEqual({ items: [{ variantId: uuid, quantity: 3 }] });
  });

  it("drops v1 carts (no variant ids)", () => {
    expect(migrateCart({ lines: [{ productId: "p-001", quantity: 1 }] }, 1)).toEqual({ items: [] });
  });

  it("passes current carts through", () => {
    const v4 = { items: [{ variantId: uuid, quantity: 1 }] };
    expect(migrateCart(v4, 4)).toBe(v4);
  });
});
