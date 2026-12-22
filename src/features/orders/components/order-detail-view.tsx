import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatMobile } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getMyOrder } from "../queries";
import type { OrderDetail } from "../types";
import { isExpired } from "../utils";
import { CancelOrderButton } from "./cancel-order-button";
import { OrderLinesAndTotals } from "./order-lines";
import { OrderStatusBadge } from "./order-status-badge";

/** Per-request (reads the session) — render inside <Suspense>. */
export async function OrderDetailView({ orderNumber, paid }: { orderNumber: string; paid: boolean }) {
  const order = await getMyOrder(orderNumber, `/account/orders/${orderNumber}`);
  if (!order) return <OrderNotFound />;

  const payable = order.status === "pending_payment" && !isExpired(order);

  return (
    <div className="flex flex-col gap-6">
      <BackLink />
      {paid && order.status === "paid" && <FormAlert tone="success">{t.orders.paidNotice}</FormAlert>}

      <header className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-h3 font-extrabold tabular-nums">{order.orderNumber}</h2>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-body-sm text-fg-muted">
            {t.orders.placedAt} {formatDateTime(order.createdAt)}
          </p>
        </div>
        {payable && (
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/checkout/pay/${order.orderNumber}`}>{t.orders.payNow}</Link>
            </Button>
            <CancelOrderButton orderId={order.id} />
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card title={t.orders.sections.items}>
          <OrderLinesAndTotals order={order} />
        </Card>
        <div className="flex flex-col gap-6">
          <Card title={t.orders.sections.timeline}>
            <Timeline order={order} />
          </Card>
          <Card title={t.orders.sections.shipping}>
            <ShippingInfo order={order} />
          </Card>
          <Card title={t.orders.sections.payment}>
            <dl className="flex flex-col gap-2 text-body-sm">
              <Info label={t.orders.paymentMethod} value={t.orders.paymentSimulated} />
              {order.paymentReference && <Info label={t.orders.paymentReference} value={order.paymentReference} />}
              {order.couponCode && <Info label={t.orders.coupon} value={order.couponCode} />}
              {order.cancelReason && <Info label={t.orders.cancelReason} value={t.orders.cancelReasons[order.cancelReason] ?? order.cancelReason} />}
            </dl>
          </Card>
          {order.customerNote && (
            <Card title={t.orders.sections.note}>
              <p className="text-body-sm whitespace-pre-line text-fg-muted">{order.customerNote}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/account/orders" className="inline-flex items-center gap-1 self-start text-body-sm font-bold text-primary underline-offset-4 hover:underline">
      <ArrowLeft className="size-4" aria-hidden />
      {t.orders.backToList}
    </Link>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
      <h3 className="font-display text-body-lg font-extrabold">{title}</h3>
      {children}
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="font-bold break-words text-fg">{value}</dd>
    </div>
  );
}

function ShippingInfo({ order }: { order: OrderDetail }) {
  const s = order.shipping;
  return (
    <dl className="flex flex-col gap-2 text-body-sm">
      <Info label={t.orders.shippingMethod} value={t.checkout.method[order.shippingMethod]} />
      {s && <Info label={t.orders.recipient} value={s.recipientName} />}
      {s && <Info label={t.orders.phone} value={formatMobile(s.phone)} />}
      {s?.type === "home_delivery" && <Info label={t.orders.address} value={`${s.postalCode} ${s.city}${s.district}${s.addressLine}`} />}
      {s?.type === "convenience_store" && <Info label={t.orders.store} value={s.storeName} />}
      {order.trackingNumber && <Info label={t.orders.trackingNumber} value={order.trackingNumber} />}
    </dl>
  );
}

function Timeline({ order }: { order: OrderDetail }) {
  return (
    <ol className="flex flex-col">
      {order.history.map((event, i) => {
        const last = i === order.history.length - 1;
        return (
          <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!last && <span aria-hidden className="absolute top-5 left-[7px] h-[calc(100%-0.75rem)] w-0.5 bg-line" />}
            <span aria-hidden className={cn("relative mt-1 size-4 shrink-0 rounded-full border-2", last ? "border-primary bg-primary" : "border-ink-400 bg-surface")} />
            <div className="flex flex-col">
              <span className="text-body-sm font-bold text-fg-strong">
                {event.fromStatus == null ? t.orders.timelineCreated : t.orders.timelineEvent(t.orders.status[event.toStatus])}
              </span>
              <span className="text-caption text-fg-muted tabular-nums">{formatDateTime(event.createdAt)}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderNotFound() {
  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <EmptyState mood="lost" title={t.orders.notFoundTitle} description={t.orders.notFoundBody} />
    </div>
  );
}

export function OrderDetailSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-24 rounded-xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
