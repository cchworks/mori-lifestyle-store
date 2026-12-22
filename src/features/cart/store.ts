"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItem } from "./types";

/**
 * Guest cart (TECHNICAL_ARCHITECTURE §3.1). The browser keeps only
 * `{ variantId, quantity }`: names, prices and stock always come from the
 * server quote (`useCartQuote`), so a tampered localStorage cannot change
 * what is charged. After login (Phase 3) these items are merged into
 * `cart_items` and this store is cleared.
 */

export const CART_STORAGE_KEY = "mori-guest-cart";

interface CartState {
  items: CartItem[];
  /** True once localStorage has been read (before that the cart is "unknown", not empty) */
  hydrated: boolean;
  isOpen: boolean;
  /** Increments on every successful add — drives the header badge bounce */
  addedPulse: number;
  /** Sets a line's quantity (adds the line if missing; 0 removes it). */
  setItemQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  /** Puts a removed line back at its old position (undo). */
  restore: (item: CartItem, index: number) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  pulse: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      hydrated: false,
      isOpen: false,
      addedPulse: 0,
      setItemQuantity: (variantId, quantity) =>
        set((s) => {
          const q = Math.max(0, Math.floor(quantity));
          if (q === 0) return { items: s.items.filter((i) => i.variantId !== variantId) };
          const exists = s.items.some((i) => i.variantId === variantId);
          return {
            items: exists
              ? s.items.map((i) => (i.variantId === variantId ? { ...i, quantity: q } : i))
              : [...s.items, { variantId, quantity: q }],
          };
        }),
      remove: (variantId) => set((s) => ({ items: s.items.filter((i) => i.variantId !== variantId) })),
      restore: (item, index) =>
        set((s) => {
          if (s.items.some((i) => i.variantId === item.variantId)) return s;
          const items = [...s.items];
          items.splice(Math.min(index, items.length), 0, item);
          return { items };
        }),
      clear: () => set({ items: [] }),
      setOpen: (isOpen) => set({ isOpen }),
      pulse: () => set((s) => ({ addedPulse: s.addedPulse + 1 })),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 4,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items }),
      migrate: (persisted, version) => migrateCart(persisted, version),
      onRehydrateStorage: () => () => useCartStore.setState({ hydrated: true }),
      // Rehydrated manually after mount (AppProviders) to avoid SSR mismatches.
      skipHydration: true,
    },
  ),
);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toItems(list: unknown): CartItem[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((l: unknown) =>
    l && typeof l === "object" && "variantId" in l && "quantity" in l && typeof l.variantId === "string" && typeof l.quantity === "number"
      ? [{ variantId: l.variantId, quantity: l.quantity }]
      : [],
  );
}

/**
 * v1: product lines without variant → dropped (cannot be priced).
 * v2: `lines` with variantId + display data → keep only id and quantity.
 * v3: ids of the stage ①② mock catalog ("p-001-v1") → dropped; the catalog
 *     now lives in the database, where variant ids are UUIDs.
 */
export function migrateCart(persisted: unknown, version: number): { items: CartItem[] } {
  if (version >= 4) return persisted as { items: CartItem[] };
  let items: CartItem[] = [];
  if (persisted && typeof persisted === "object") {
    if (version === 3 && "items" in persisted) items = toItems(persisted.items);
    if (version === 2 && "lines" in persisted) items = toItems(persisted.lines);
  }
  return { items: items.filter((i) => UUID_RE.test(i.variantId)) };
}

export const selectCount = (s: CartState) => s.items.reduce((n, i) => n + i.quantity, 0);
export const selectQuantityOf = (variantId: string) => (s: CartState) =>
  s.items.find((i) => i.variantId === variantId)?.quantity ?? 0;
