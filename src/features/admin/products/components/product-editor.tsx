import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { AdminPageHeader } from "../../shell/admin-page";
import { getAdminProduct, listCategoryOptions } from "../queries";
import { ProductForm } from "./product-form";
import { ProductImages } from "./product-images";
import { ProductRowActions } from "./product-row-actions";
import { ProductStatusBadge } from "./product-status-badge";

const p = t.admin.products;

export function BackToProducts() {
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-3 mb-2 self-start">
      <Link href="/admin/products">
        <ArrowLeft aria-hidden />
        {p.backToList}
      </Link>
    </Button>
  );
}

/** New product: categories are read after the admin check (inside Suspense). */
export async function NewProductEditor() {
  const categories = await listCategoryOptions();
  return (
    <>
      <AdminPageHeader title={p.newTitle} description={p.newBody} />
      <ProductForm product={null} categories={categories} />
    </>
  );
}

export async function EditProductEditor({ id }: { id: string }) {
  const [product, categories] = await Promise.all([getAdminProduct(id), listCategoryOptions()]);
  if (!product) {
    return (
      <EmptyState
        title={p.notFoundTitle}
        description={p.notFoundBody}
        action={
          <Button asChild variant="secondary">
            <Link href="/admin/products">{p.backToList}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <>
      <AdminPageHeader
        title={product.name}
        description={p.lastUpdated(formatDateTime(product.updatedAt))}
        actions={
          <div className="flex items-center gap-2">
            <ProductStatusBadge status={product.status} />
            <ProductRowActions product={product} context="page" />
          </div>
        }
      />
      {/* key: a save that changes values on the server remounts the form with fresh defaults */}
      <ProductForm
        key={product.updatedAt}
        product={product}
        categories={categories}
        media={<ProductImages productId={product.id} productName={product.name} images={product.images} />}
      />
    </>
  );
}
