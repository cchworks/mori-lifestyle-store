import { Suspense } from "react";
import { OrderTable } from "@/features/admin/orders/components/order-table";
import { orderListParamsSchema } from "@/features/admin/orders/schemas";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.orders.title };

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title={t.admin.orders.title} description={t.admin.orders.body} />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((sp) => (
          <OrderTable params={orderListParamsSchema.parse(sp)} />
        ))}
      </Suspense>
    </div>
  );
}
