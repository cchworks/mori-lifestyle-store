import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/section";
import { CatalogListingFromParams, CatalogListingSkeleton } from "@/features/catalog/components/catalog-listing";
import { CategoryEmptyState, CategoryHeader } from "@/features/catalog/components/category-header";
import { getCategoryBySlug, listCategories } from "@/features/catalog/queries";
import { t } from "@/lib/i18n";

export async function generateStaticParams() {
  return (await listCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const category = await getCategoryBySlug((await params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: `${category.name}｜${t.catalog.allProductsDescription}`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

/**
 * `params` is awaited inside <Suspense> so the route keeps an App Shell for
 * categories that were not prerendered (regenerated after admin changes).
 */
export default function CategoryPage({ params, searchParams }: PageProps<"/categories/[slug]">) {
  return (
    <Container className="flex flex-col gap-8 py-8 md:py-12">
      <Suspense fallback={<CatalogListingSkeleton />}>
        {params.then(({ slug }) => (
          <CategoryContent slug={slug} searchParams={searchParams} />
        ))}
      </Suspense>
    </Container>
  );
}

async function CategoryContent({ slug, searchParams }: { slug: string; searchParams: PageProps<"/categories/[slug]">["searchParams"] }) {
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  return (
    <>
      <CategoryHeader category={category} />
      <Suspense fallback={<CatalogListingSkeleton />}>
        <CatalogListingFromParams
          scope={{ pathname: `/categories/${category.slug}`, categoryInPath: true }}
          fixed={{ category: category.slug }}
          searchParams={searchParams}
          emptyState={<CategoryEmptyState />}
        />
      </Suspense>
    </>
  );
}
