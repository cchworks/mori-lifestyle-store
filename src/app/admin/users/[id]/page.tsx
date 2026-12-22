import { Suspense } from "react";
import { UserDetailPanel, UserDetailSkeleton } from "@/features/admin/users/components/user-detail";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.users.title };

export default function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<UserDetailSkeleton />}>
      {params.then(({ id }) => (
        <UserDetailPanel id={id} />
      ))}
    </Suspense>
  );
}
