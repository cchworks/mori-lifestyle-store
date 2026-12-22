import Link from "next/link";
import { ProductMedia } from "@/features/catalog/components/product-media";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { OrderDetail } from "../types";

/** Items + totals from the order snapshot (what was charged, not today's prices). */
export function OrderLinesAndTotals({ order }: { order: OrderDetail }) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y-2 divide-dashed divide-line">
        {order.lines.map((line) => (
          <li key={line.id} className="flex gap-3 py-3 first:pt-0">
            <Link href={`/products/${line.productSlug}`} className="w-14 shrink-0" tabIndex={-1} aria-hidden>
              <ProductMedia product={line} radius="md" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-body-sm">
              <Link href={`/products/${line.productSlug}`} className="font-bold leading-snug text-fg-strong hover:text-primary">
                {line.productName}
              </Link>
              {line.variantName && <p className="text-fg-muted">{line.variantName}</p>}
              <p className="text-fg-muted tabular-nums">
                {formatPrice(line.unitPrice)} {t.checkout.summary.itemQty(line.quantity)}
              </p>
            </div>
            <p className="shrink-0 text-body-sm font-bold tabular-nums">{formatPrice(line.lineTotal)}</p>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-2 border-t-2 border-dashed border-line pt-4 tabular-nums">
        <Row label={t.cart.subtotal} value={formatPrice(order.subtotal)} />
        {order.discountTotal > 0 && (
          <Row label={`${t.checkout.summary.discount}${order.couponCode ? `（${order.couponCode}）` : ""}`} value={`− ${formatPrice(order.discountTotal)}`} success />
        )}
        <Row
          label={`${t.cart.shippingFee}・${t.checkout.method[order.shippingMethod]}`}
          value={order.shippingFee === 0 ? t.cart.freeShipping : formatPrice(order.shippingFee)}
          success={order.shippingFee === 0}
        />
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-dashed border-line pt-3">
          <dt className="font-display font-bold">{t.cart.total}</dt>
          <dd className="font-display text-h3 font-extrabold">{formatPrice(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}

function Row({ label, value, success }: { label: string; value: string; success?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-body-sm">
      <dt className="text-fg-muted">{label}</dt>
      <dd className={cn("font-bold", success ? "text-success" : "text-fg")}>{value}</dd>
    </div>
  );
}
