import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductMedia } from "@/features/catalog/components/product-media";
import { formatDateTime, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { listMyOrders } from "../queries";
import { OrderStatusBadge } from "./order-status-badge";

/** Per-request (reads the session) — render inside <Suspense>. */
export async function OrderList() {
  const orders = await listMyOrders();

  if (orders.length === 0) {
    return (
      <EmptyState
        mood="sleepy"
        title={t.orders.emptyTitle}
        description={t.orders.emptyBody}
        action={
          <Button asChild>
            <Link href="/products">{t.cart.startShopping}</Link>
          </Button>
        }
      />
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => (
        <li key={o.id}>
          <Link
            href={`/account/orders/${o.orderNumber}`}
            className="group flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-soft transition-shadow hover:shadow-lift sm:flex-row sm:items-center sm:p-6"
          >
            <div className="flex shrink-0 -space-x-3" aria-hidden>
              {o.previews.map((p, i) => (
                <div key={i} className="w-12 rounded-md ring-2 ring-surface">
                  <ProductMedia product={p} radius="md" />
                </div>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-extrabold tabular-nums text-fg-strong">{o.orderNumber}</span>
                <OrderStatusBadge status={o.status} />
              </div>
              <p className="text-body-sm text-fg-muted">
                {t.orders.placedAt} {formatDateTime(o.createdAt)}・<span className="whitespace-nowrap">{t.orders.itemCount(o.itemCount)}</span>
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="font-display text-body-lg font-extrabold tabular-nums">{formatPrice(o.total)}</span>
              <span className="flex items-center gap-1 text-body-sm font-bold whitespace-nowrap text-primary">
                {o.status === "pending_payment" ? t.orders.payNow : t.orders.viewDetail}
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OrderListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{t.common.loading}</span>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-28 rounded-xl" />
      ))}
    </div>
  );
}
