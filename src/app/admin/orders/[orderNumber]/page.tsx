import { Suspense } from "react";
import { OrderDetailPanel, OrderDetailSkeleton } from "@/features/admin/orders/components/order-detail";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.orders.title };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[orderNumber]">) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      {params.then(({ orderNumber }) => (
        <OrderDetailPanel orderNumber={orderNumber} />
      ))}
    </Suspense>
  );
}
