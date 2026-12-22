import { Suspense } from "react";
import { HistoryTable } from "@/features/admin/inventory/components/history-table";
import { InventoryTabs } from "@/features/admin/inventory/components/inventory-tabs";
import { historyParamsSchema } from "@/features/admin/inventory/schemas";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.inventory.tabHistory };

export default function AdminInventoryHistoryPage({ searchParams }: PageProps<"/admin/inventory/history">) {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title={t.admin.inventory.title} description={t.admin.inventory.body} />
      <InventoryTabs current="history" />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((sp) => (
          <HistoryTable params={historyParamsSchema.parse(sp)} />
        ))}
      </Suspense>
    </div>
  );
}
