import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderLinesAndTotals, OrderStatusBadge } from "@/features/orders";
import { formatDateTime, formatMobile } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AdminCard } from "../../shell/admin-page";
import { getAdminOrder } from "../queries";
import type { AdminOrderDetail, AdminStatusEvent } from "../types";
import { OrderStatusActions } from "./order-status-actions";
import { TrackingEditor } from "./tracking-editor";

const o = t.admin.orders;

/** Per-request — render inside <Suspense>. */
export async function OrderDetailPanel({ orderNumber }: { orderNumber: string }) {
  const order = await getAdminOrder(orderNumber);
  if (!order) return <AdminOrderNotFound />;

  return (
    <div className="flex flex-col gap-6">
      <BackToOrders />
      <header className="flex flex-col gap-1 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-h3 font-extrabold tabular-nums">{order.orderNumber}</h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="text-body-sm text-fg-muted tabular-nums">
          {o.placedAt} {formatDateTime(order.createdAt)}
          {order.status === "pending_payment" && `・${o.expiresAt(formatDateTime(order.expiresAt))}`}
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <AdminCard title={o.sections.process}>
            <OrderStatusActions orderId={order.id} orderNumber={order.orderNumber} status={order.status} />
          </AdminCard>
          <AdminCard title={o.sections.items}>
            <OrderLinesAndTotals order={order} />
          </AdminCard>
          <AdminCard title={o.sections.history}>
            <History events={order.history} />
          </AdminCard>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-1">
          <AdminCard title={o.sections.customer}>
            <dl className="flex flex-col gap-2 text-body-sm">
              <Info label={o.member} value={order.customerName ?? "—"} />
              <Info label={o.email} value={order.email ?? "—"} />
            </dl>
          </AdminCard>
          <AdminCard title={o.sections.shipping}>
            <ShippingInfo order={order} />
          </AdminCard>
          <AdminCard title={o.sections.payment}>
            <dl className="flex flex-col gap-2 text-body-sm">
              <Info label={t.orders.paymentMethod} value={t.orders.paymentSimulated} />
              {order.paidAt && <Info label={o.paidAt} value={formatDateTime(order.paidAt)} />}
              {order.paymentReference && <Info label={t.orders.paymentReference} value={order.paymentReference} />}
              {order.couponCode && <Info label={t.orders.coupon} value={order.couponCode} />}
              {order.cancelReason && <Info label={t.orders.cancelReason} value={t.orders.cancelReasons[order.cancelReason] ?? order.cancelReason} />}
            </dl>
          </AdminCard>
          {order.customerNote && (
            <AdminCard title={o.sections.note}>
              <p className="text-body-sm whitespace-pre-line text-fg-muted">{order.customerNote}</p>
            </AdminCard>
          )}
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="font-bold break-words text-fg">{children ?? value}</dd>
    </div>
  );
}

function ShippingInfo({ order }: { order: AdminOrderDetail }) {
  const s = order.shipping;
  const shipped = order.status === "shipped" || order.status === "delivered";
  return (
    <dl className="flex flex-col gap-2 text-body-sm">
      <Info label={t.orders.shippingMethod} value={t.checkout.method[order.shippingMethod]} />
      {s && <Info label={t.orders.recipient} value={s.recipientName} />}
      {s && <Info label={t.orders.phone} value={formatMobile(s.phone)} />}
      {s?.type === "home_delivery" && <Info label={t.orders.address} value={`${s.postalCode} ${s.city}${s.district}${s.addressLine}`} />}
      {s?.type === "convenience_store" && <Info label={t.orders.store} value={s.storeName} />}
      <Info label={o.tracking}>
        {order.trackingNumber ? <span className="font-mono">{order.trackingNumber}</span> : <span className="font-normal text-fg-muted">{o.trackingNone}</span>}
      </Info>
      {shipped && order.trackingNumber && (
        <div className="-mb-1 flex justify-end">
          <TrackingEditor orderId={order.id} orderNumber={order.orderNumber} tracking={order.trackingNumber} />
        </div>
      )}
    </dl>
  );
}

const byLabel = (by: AdminStatusEvent["by"]) => (by.kind === "staff" ? by.name : by.kind === "customer" ? o.history.customer : o.history.system);

function History({ events }: { events: AdminStatusEvent[] }) {
  return (
    <ol className="flex flex-col">
      {events.map((event, i) => {
        const last = i === events.length - 1;
        const note = event.note ? (t.orders.cancelReasons[event.note] ?? event.note) : null;
        return (
          <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!last && <span aria-hidden className="absolute top-5 left-[7px] h-[calc(100%-0.75rem)] w-0.5 bg-line" />}
            <span aria-hidden className={cn("relative mt-1 size-4 shrink-0 rounded-full border-2", last ? "border-primary bg-primary" : "border-ink-400 bg-surface")} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-2 text-body-sm font-bold text-fg-strong">
                {event.fromStatus == null ? o.history.created : <OrderStatusBadge status={event.toStatus} />}
                <span className="font-normal text-fg-muted">{byLabel(event.by)}</span>
              </span>
              <span className="text-caption text-fg-muted tabular-nums">{formatDateTime(event.createdAt)}</span>
              {note && <span className="text-body-sm break-words text-fg">{note}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function BackToOrders() {
  return (
    <Link href="/admin/orders" className="inline-flex items-center gap-1 self-start text-body-sm font-bold text-primary underline-offset-4 hover:underline">
      <ArrowLeft className="size-4" aria-hidden />
      {o.backToList}
    </Link>
  );
}

function AdminOrderNotFound() {
  return (
    <div className="flex flex-col gap-4">
      <BackToOrders />
      <div className="rounded-xl bg-surface shadow-soft">
        <EmptyState mood="lost" title={o.notFoundTitle} description={o.notFoundBody} />
      </div>
    </div>
  );
}

export function OrderDetailSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-5 w-28 rounded-md" />
      <Skeleton className="h-24 rounded-xl" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
