import { Suspense } from "react";
import { BackToProducts, EditProductEditor } from "@/features/admin/products/components/product-editor";
import { AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.products.editTitle };

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <div className="flex flex-col">
      <BackToProducts />
      <Suspense fallback={<AdminPageSkeleton />}>{params.then(({ id }) => <EditProductEditor id={id} />)}</Suspense>
    </div>
  );
}
