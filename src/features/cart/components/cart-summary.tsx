"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CartQuote } from "../types";
import { FreeShippingProgress } from "./free-shipping-progress";

interface CartSummaryProps {
  quote: CartQuote;
  /** Newer quote loading: totals fade and checkout waits */
  stale?: boolean;
  className?: string;
  /** Called when the checkout link is followed (closes the drawer) */
  onCheckout?: () => void;
}

/** Totals exactly as the server computed them — the client adds nothing up. */
export function CartSummary({ quote, stale, className, onCheckout }: CartSummaryProps) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <FreeShippingProgress subtotal={quote.subtotal} />

      <dl className={cn("flex flex-col gap-2 tabular-nums transition-opacity", stale && "opacity-50")} aria-busy={stale}>
        <div className="flex items-baseline justify-between gap-4 text-body-sm">
          <dt className="text-fg-muted">{t.cart.subtotal}</dt>
          <dd className="font-bold text-fg">{formatPrice(quote.subtotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 text-body-sm">
          <dt className="text-fg-muted">{t.cart.shippingFee}</dt>
          <dd className={cn("font-bold", quote.shippingFee === 0 ? "text-success" : "text-fg")}>
            {quote.shippingFee === 0 ? t.cart.freeShipping : formatPrice(quote.shippingFee)}
          </dd>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-dashed border-line pt-3">
          <dt className="font-display font-bold">{t.cart.total}</dt>
          <dd className="font-display text-h3 font-extrabold">{formatPrice(quote.total)}</dd>
        </div>
      </dl>

      <p className="-mt-2 text-caption text-fg-muted">{t.cart.shippingNote}</p>

      {!quote.canCheckout && quote.lines.length > 0 && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-body-sm font-bold text-danger">
          {t.cart.checkoutBlocked}
        </p>
      )}

      {quote.canCheckout && !stale ? (
        // Login is required for checkout (decision A4): Proxy sends guests to /login?next=/checkout.
        <Button asChild size="lg" block>
          <Link href="/checkout" onClick={onCheckout}>
            {t.cart.checkout}
          </Link>
        </Button>
      ) : (
        <Button size="lg" block disabled>
          {t.cart.checkout}
        </Button>
      )}
    </div>
  );
}
