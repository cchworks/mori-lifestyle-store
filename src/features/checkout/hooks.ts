"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ActionResult } from "@/lib/action-result";
import { t } from "@/lib/i18n";
import type { CheckoutItems, ShippingMethod } from "./schemas";
import type { CheckoutQuote } from "./types";

export class CheckoutRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "CheckoutRequestError";
  }
}

export interface CheckoutQuoteParams {
  items: CheckoutItems;
  shippingMethod: ShippingMethod;
  couponCode?: string;
}

export const checkoutKeys = {
  quote: (p: CheckoutQuoteParams) => ["checkout", "quote", p] as const,
};

export async function fetchCheckoutQuote(params: CheckoutQuoteParams, signal?: AbortSignal): Promise<CheckoutQuote> {
  let res: Response;
  try {
    res = await fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new CheckoutRequestError("NETWORK", t.cart.errors.network);
  }
  const body = (await res.json().catch(() => null)) as ActionResult<CheckoutQuote> | null;
  if (!body) throw new CheckoutRequestError("NETWORK", t.cart.errors.network);
  if (!body.ok) throw new CheckoutRequestError(body.error.code, body.error.message);
  return body.data;
}

/** Database-priced checkout (quote_checkout). Re-runs when lines, shipping or coupon change. */
export function useCheckoutQuote(params: CheckoutQuoteParams, enabled: boolean) {
  return useQuery({
    queryKey: checkoutKeys.quote(params),
    queryFn: ({ signal }) => fetchCheckoutQuote(params, signal),
    enabled: enabled && params.items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    retry: (count, error) => !(error instanceof CheckoutRequestError && error.code !== "NETWORK" && error.code !== "UNKNOWN") && count < 2,
  });
}
