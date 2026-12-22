import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { CatalogListingFromParams, CatalogListingSkeleton } from "@/features/catalog/components/catalog-listing";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.catalog.metaProducts,
  description: t.catalog.allProductsDescription,
  alternates: { canonical: "/products" },
};

/** Static heading shell; the listing streams in once the search params are read. */
export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading
        as="h1"
        eyebrow={{ jp: t.catalog.allProductsEyebrowJp, label: t.nav.shop, tone: "sakura" }}
        title={t.catalog.allProducts}
        description={t.catalog.allProductsDescription}
      />
      <Suspense fallback={<CatalogListingSkeleton />}>
        <CatalogListingFromParams scope={{ pathname: "/products" }} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
