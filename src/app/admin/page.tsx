import { Suspense } from "react";
import { DashboardView } from "@/features/admin/dashboard/components/dashboard-view";
import { dashboardDaysSchema } from "@/features/admin/dashboard/queries";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export default function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <AdminPageHeader title={t.admin.dashboard.title} description={t.admin.dashboard.body} />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((p) => (
          <DashboardView days={dashboardDaysSchema.parse(p.days)} />
        ))}
      </Suspense>
    </>
  );
}
