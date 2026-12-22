import { Suspense } from "react";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { UserTable } from "@/features/admin/users/components/user-table";
import { userListParamsSchema } from "@/features/admin/users/schemas";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.users.title };

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title={t.admin.users.title} description={t.admin.users.body} />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((sp) => (
          <UserTable params={userListParamsSchema.parse(sp)} />
        ))}
      </Suspense>
    </div>
  );
}
