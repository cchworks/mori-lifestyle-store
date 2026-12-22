import { Suspense } from "react";
import { InventoryTable } from "@/features/admin/inventory/components/inventory-table";
import { InventoryTabs } from "@/features/admin/inventory/components/inventory-tabs";
import { inventoryListParamsSchema } from "@/features/admin/inventory/schemas";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.inventory.title };

export default function AdminInventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title={t.admin.inventory.title} description={t.admin.inventory.body} />
      <InventoryTabs current="stock" />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((sp) => (
          <InventoryTable params={inventoryListParamsSchema.parse(sp)} />
        ))}
      </Suspense>
    </div>
  );
}
