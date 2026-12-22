"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import { t } from "@/lib/i18n";
import { addToCartAction, updateCartItemAction } from "./actions";
import { selectQuantityOf, useCartStore } from "./store";
import type { CartItem, CartQuote } from "./types";

export const cartKeys = {
  all: ["cart"] as const,
  quote: (items: readonly CartItem[]) => ["cart", "quote", items] as const,
};

/** Expected failure from the cart API; `message` is user-facing copy. */
export class CartRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "CartRequestError";
  }
}

const messageOf = (error: unknown) => (error instanceof CartRequestError ? error.message : t.cart.errors.network);

export async function fetchCartQuote(items: readonly CartItem[], signal?: AbortSignal): Promise<CartQuote> {
  let res: Response;
  try {
    res = await fetch("/api/cart/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // cancelled by TanStack Query, not a failure
    throw new CartRequestError("NETWORK", t.cart.errors.network);
  }
  const body = (await res.json().catch(() => null)) as ActionResult<CartQuote> | null;
  if (!body) throw new CartRequestError("NETWORK", t.cart.errors.network);
  if (!body.ok) throw new CartRequestError(body.error.code, body.error.message);
  return body.data;
}

/**
 * Server-priced view of the guest cart. Quantities shown in steppers come
 * from the store (instant); prices and totals come from this quote.
 */
export function useCartQuote() {
  const items = useCartStore(useShallow((s) => s.items));
  const hydrated = useCartStore((s) => s.hydrated);
  const query = useQuery({
    queryKey: cartKeys.quote(items),
    queryFn: ({ signal }) => fetchCartQuote(items, signal),
    enabled: hydrated && items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
  return { ...query, items, hydrated, isEmpty: hydrated && items.length === 0 };
}

/**
 * Mounted once (in CartDrawer, which is always rendered): when the server
 * lowers a quantity because stock dropped, the stored cart follows and the
 * shopper is told once.
 */
export function useCartQuoteSync() {
  const { data, isPlaceholderData } = useCartQuote();
  const announced = useRef(new Set<string>());

  useEffect(() => {
    if (!data || isPlaceholderData) return;
    const { setItemQuantity } = useCartStore.getState();
    for (const line of data.lines) {
      if (line.status !== "adjusted" || line.quantity === 0) continue;
      setItemQuantity(line.variantId, line.quantity);
      const key = `${line.variantId}:${line.quantity}`;
      if (!announced.current.has(key)) {
        announced.current.add(key);
        toast({ tone: "info", title: t.cart.adjustedToast(line.quantity), description: line.product?.name });
      }
    }
  }, [data, isPlaceholderData]);
}

interface AddVariables {
  variantId: string;
  quantity: number;
  /** For the confirmation toast */
  name: string;
}

export function useAddToCart() {
  return useMutation({
    mutationFn: async ({ variantId, quantity }: AddVariables) => {
      const currentQuantity = selectQuantityOf(variantId)(useCartStore.getState());
      const result = await addToCartAction({ variantId, quantity, currentQuantity });
      if (!result.ok) throw new CartRequestError(result.error.code, result.error.message);
      return result.data;
    },
    onSuccess: (decision, { name }) => {
      const { setItemQuantity, pulse, setOpen } = useCartStore.getState();
      setItemQuantity(decision.variantId, decision.quantity);
      pulse();
      toast(
        decision.adjusted
          ? { tone: "info", title: t.cart.adjustedToast(decision.quantity), description: name }
          : { title: t.cart.addedToast, description: name, action: { label: t.cart.viewCart, onClick: () => setOpen(true) } },
      );
    },
    onError: (error) => toast({ tone: "error", title: messageOf(error) }),
  });
}

export function useUpdateCartQuantity() {
  return useMutation({
    mutationFn: async ({ variantId, quantity }: { variantId: string; quantity: number }) => {
      const result = await updateCartItemAction({ variantId, quantity });
      if (!result.ok) throw new CartRequestError(result.error.code, result.error.message);
      return result.data;
    },
    // Optimistic: the stepper moves at once; the server confirms or corrects it.
    onMutate: ({ variantId, quantity }) => {
      const previous = selectQuantityOf(variantId)(useCartStore.getState());
      useCartStore.getState().setItemQuantity(variantId, quantity);
      return { previous };
    },
    onSuccess: (decision, vars) => {
      if (decision.quantity !== vars.quantity) {
        useCartStore.getState().setItemQuantity(decision.variantId, decision.quantity);
        toast({ tone: "info", title: t.cart.adjustedToast(decision.quantity) });
      }
    },
    onError: (error, vars, context) => {
      if (context && context.previous > 0) useCartStore.getState().setItemQuantity(vars.variantId, context.previous);
      toast({ tone: "error", title: messageOf(error) });
    },
  });
}

/** Guest cart removal is local; an undo toast makes mistakes cheap. */
export function useRemoveCartItem() {
  return ({ variantId, name }: { variantId: string; name: string }) => {
    const { items, remove, restore } = useCartStore.getState();
    const index = items.findIndex((i) => i.variantId === variantId);
    const item = items[index];
    if (!item) return;
    remove(variantId);
    toast({
      tone: "info",
      title: t.cart.removedToast(name),
      action: { label: t.cart.undo, onClick: () => restore(item, index) },
    });
  };
}
