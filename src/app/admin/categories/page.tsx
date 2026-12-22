import { Suspense } from "react";
import { NewCategoryButton } from "@/features/admin/categories/components/category-row-actions";
import { CategoryTable } from "@/features/admin/categories/components/category-table";
import { categoryListParamsSchema } from "@/features/admin/categories/schemas";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.categories.title };

export default function AdminCategoriesPage({ searchParams }: PageProps<"/admin/categories">) {
  return (
    <>
      <AdminPageHeader title={t.admin.categories.title} description={t.admin.categories.body} actions={<NewCategoryButton />} />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((sp) => (
          <CategoryTable params={categoryListParamsSchema.parse(sp)} />
        ))}
      </Suspense>
    </>
  );
}
