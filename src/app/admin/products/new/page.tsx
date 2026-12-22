import { Suspense } from "react";
import { BackToProducts, NewProductEditor } from "@/features/admin/products/components/product-editor";
import { AdminPageSkeleton } from "@/features/admin/shell/admin-page";
import { t } from "@/lib/i18n";

export const metadata = { title: t.admin.products.newTitle };

export default function NewProductPage() {
  return (
    <div className="flex flex-col">
      <BackToProducts />
      <Suspense fallback={<AdminPageSkeleton />}>
        <NewProductEditor />
      </Suspense>
    </div>
  );
}
