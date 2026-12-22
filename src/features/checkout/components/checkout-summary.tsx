"use client";

import { AlertCircle, PackageX, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductMedia } from "@/features/catalog/components/product-media";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CheckoutQuote } from "../types";

interface CheckoutSummaryProps {
  quote: CheckoutQuote;
  stale: boolean;
  placing: boolean;
  formId: string;
}

/** Lines and totals exactly as quote_checkout returned them. */
export function CheckoutSummary({ quote, stale, placing, formId }: CheckoutSummaryProps) {
  const blocked = quote.lines.some((l) => l.status !== "ok");

  return (
    <section aria-labelledby="checkout-summary-title" className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
      <h2 id="checkout-summary-title" className="font-display text-body-lg font-extrabold">
        {t.checkout.summary.title}
      </h2>

      <ul className="flex flex-col divide-y-2 divide-dashed divide-line">
        {quote.lines.map((line) => (
          <li key={line.variantId} className="flex gap-3 py-3 first:pt-0">
            <div className="w-14 shrink-0">
              {line.product ? (
                <ProductMedia product={line.product} radius="md" dimmed={line.status !== "ok"} />
              ) : (
                <div className="grid aspect-4/5 place-items-center rounded-md bg-surface-sunken text-fg-subtle">
                  <PackageX className="size-5" aria-hidden />
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-body-sm">
              <p className="font-bold leading-snug text-fg-strong">{line.product?.name ?? t.cart.unavailableName}</p>
              {line.product?.variantName && <p className="text-fg-muted">{line.product.variantName}</p>}
              <p className="text-fg-muted tabular-nums">
                {formatPrice(line.unitPrice)} {t.checkout.summary.itemQty(line.quantity)}
              </p>
              {line.status !== "ok" && (
                <p className="flex items-center gap-1 font-bold text-danger">
                  <AlertCircle className="size-4 shrink-0" aria-hidden />
                  {line.status === "insufficient_stock"
                    ? t.checkout.summary.lineIssue.insufficient_stock(line.stock)
                    : t.checkout.summary.lineIssue.unavailable}
                </p>
              )}
            </div>
            <p className={cn("shrink-0 text-body-sm font-bold tabular-nums", line.status !== "ok" && "text-fg-subtle line-through")}>
              {formatPrice(line.unitPrice * line.quantity)}
            </p>
          </li>
        ))}
      </ul>

      <dl className={cn("flex flex-col gap-2 border-t-2 border-dashed border-line pt-4 tabular-nums transition-opacity", stale && "opacity-50")} aria-busy={stale}>
        <Row label={t.cart.subtotal} value={formatPrice(quote.subtotal)} />
        {quote.discountTotal > 0 && (
          <Row label={`${t.checkout.summary.discount}${quote.coupon ? `（${quote.coupon.code}）` : ""}`} value={`− ${formatPrice(quote.discountTotal)}`} tone="success" />
        )}
        <Row
          label={`${t.cart.shippingFee}・${t.checkout.method[quote.shippingMethod]}`}
          value={quote.shippingFee === 0 ? t.cart.freeShipping : formatPrice(quote.shippingFee)}
          tone={quote.shippingFee === 0 ? "success" : undefined}
        />
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-dashed border-line pt-3">
          <dt className="font-display font-bold">{t.cart.total}</dt>
          <dd className="font-display text-h3 font-extrabold">{formatPrice(quote.total)}</dd>
        </div>
      </dl>

      {blocked && (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-md bg-danger-soft px-3 py-2 text-body-sm font-bold text-danger">
          {t.checkout.summary.blocked}
          <Link href="/cart" className="underline underline-offset-4">
            {t.checkout.summary.backToCart}
          </Link>
        </div>
      )}

      <Button type="submit" form={formId} size="lg" block loading={placing} disabled={!quote.canPlace || stale}>
        {t.checkout.summary.place}
      </Button>

      <p className="flex items-start gap-2 text-caption text-fg-muted">
        <ShieldCheck className="size-4 shrink-0" aria-hidden />
        {t.checkout.summary.secure}
      </p>
    </section>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-body-sm">
      <dt className="text-fg-muted">{label}</dt>
      <dd className={cn("font-bold", tone === "success" ? "text-success" : "text-fg")}>{value}</dd>
    </div>
  );
}
