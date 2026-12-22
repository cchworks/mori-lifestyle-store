"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";
import { CartContents } from "./cart-contents";
import { CartSummary } from "./cart-summary";

/** /cart body: lines on the left, sticky order summary on the right (stacked on mobile). */
export function CartPageView() {
  return (
    <CartContents
      size="md"
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12"
      listClassName="rounded-xl bg-surface px-5 shadow-soft sm:px-6"
      renderSummary={(quote, stale) => (
        <aside aria-labelledby="cart-summary-title" className="rounded-xl bg-surface p-5 shadow-soft sm:p-6 lg:sticky lg:top-28">
          <h2 id="cart-summary-title" className="mb-4 font-display text-h3 font-extrabold">
            {t.cart.summary}
          </h2>
          <CartSummary quote={quote} stale={stale} />
          <Link
            href="/products"
            className="mt-4 block text-center text-body-sm font-bold text-primary underline-offset-4 hover:underline"
          >
            {t.cart.continueShopping}
          </Link>
        </aside>
      )}
    />
  );
}
