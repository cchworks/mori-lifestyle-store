import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getMyOrder } from "../queries";
import { isExpired } from "../utils";
import { OrderNotFound } from "./order-detail-view";
import { OrderLinesAndTotals } from "./order-lines";
import { OrderStatusBadge } from "./order-status-badge";
import { PaymentPanel } from "./payment-panel";

/** Simulated payment step for one pending order. Per-request — render inside <Suspense>. */
export async function PaymentView({ orderNumber }: { orderNumber: string }) {
  const order = await getMyOrder(orderNumber, `/checkout/pay/${orderNumber}`);
  if (!order) return <OrderNotFound />;
  const payable = order.status === "pending_payment" && !isExpired(order);

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <section className="flex flex-col gap-5 rounded-xl bg-surface p-5 shadow-soft sm:p-8">
        <FormAlert tone="success">{t.payment.simulatedNotice}</FormAlert>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-fg-muted">{t.payment.orderNumber}</dt>
            <dd className="flex flex-wrap items-center gap-2 font-display font-extrabold tabular-nums">
              {order.orderNumber}
              <OrderStatusBadge status={order.status} />
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-fg-muted">{t.payment.amountDue}</dt>
            <dd className="font-display text-h2 font-extrabold tabular-nums">{formatPrice(order.total)}</dd>
          </div>
        </dl>
        {payable ? (
          <PaymentPanel orderId={order.id} orderNumber={order.orderNumber} expiresAt={order.expiresAt} variantIds={order.lines.map((l) => l.variantId)} />
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p className="text-body-sm text-fg-muted">{t.payment.notPayable}</p>
            <Button asChild variant="secondary">
              <Link href={`/account/orders/${order.orderNumber}`}>{t.payment.viewOrder}</Link>
            </Button>
          </div>
        )}
      </section>
      <section className="rounded-xl bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="mb-4 font-display text-body-lg font-extrabold">{t.checkout.summary.title}</h2>
        <OrderLinesAndTotals order={order} />
      </section>
    </div>
  );
}
