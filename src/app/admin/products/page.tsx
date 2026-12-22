import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { ProductTable } from "@/features/admin/products/components/product-table";
import { listParamsSchema } from "@/features/admin/products/schemas";
import { AdminPageHeader, AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.products.title };

/** List state (search, filters, page) lives in the URL; invalid values fall back to defaults. */
export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <AdminPageHeader
        title={t.admin.products.title}
        description={t.admin.products.body}
        actions={
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus aria-hidden />
              {t.admin.products.new}
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<AdminPageSkeleton />}>
        {searchParams.then((sp) => (
          <ProductTable params={listParamsSchema.parse(sp)} />
        ))}
      </Suspense>
    </>
  );
}
