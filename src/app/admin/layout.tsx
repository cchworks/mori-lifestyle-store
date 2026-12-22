import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminGate, AdminShell } from "@/features/admin/shell/admin-shell";
import { AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: { default: t.admin.metaTitle, template: `%s｜${t.admin.metaTitle}` },
  robots: { index: false, follow: false },
};

/**
 * Back office (own layout, outside the shop route group).
 * Proxy already returns 404 to non-admins; AdminGate re-checks on the server
 * before any page renders, and every admin RPC checks is_admin() in Postgres.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell>
      <Suspense fallback={<AdminPageSkeleton />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </AdminShell>
  );
}
