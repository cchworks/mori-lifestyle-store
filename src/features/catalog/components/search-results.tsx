import Link from "next/link";
import { CategoryIcon } from "@/components/illustrations/category-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import { listCategories } from "../queries";
import { parseCatalogSearchParams, type RawSearchParams } from "../schemas";
import type { Category } from "../types";
import { CatalogListing, CatalogListingSkeleton } from "./catalog-listing";

/** /search body: prompt when there is no keyword, otherwise the filtered listing. */
export async function SearchResults({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const query = parseCatalogSearchParams(await searchParams);
  const categories = await listCategories();

  if (!query.q) {
    return (
      <div className="flex flex-col items-center gap-8">
        <EmptyState mood="happy" title={t.searchPage.promptTitle} description={t.searchPage.promptBody} />
        <CategoryChips categories={categories} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-h3 font-extrabold text-fg-strong">{t.searchPage.resultsTitle(query.q)}</h2>
      <CatalogListing
        scope={{ pathname: "/search", isSearchPage: true }}
        query={query}
        emptyState={
          <div className="flex flex-col items-center gap-6">
            <EmptyState mood="confused" title={t.searchPage.emptyTitle(query.q)} description={t.searchPage.emptyBody} />
            <CategoryChips categories={categories} />
          </div>
        }
      />
    </div>
  );
}

export function SearchResultsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-7 w-56" />
      <CatalogListingSkeleton />
    </div>
  );
}

function CategoryChips({ categories }: { categories: readonly Category[] }) {
  return (
    <section aria-labelledby="popular-categories" className="flex flex-col items-center gap-3">
      <h2 id="popular-categories" className="font-display text-body-sm font-extrabold text-fg-muted">
        {t.searchPage.popularCategories}
      </h2>
      <ul className="flex flex-wrap justify-center gap-2">
        {categories.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/categories/${c.slug}`}
              className="inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pr-4 pl-2 text-body-sm font-bold whitespace-nowrap text-fg-strong shadow-soft transition-colors hover:bg-sakura-100"
            >
              <CategoryIcon name={c.icon} className="size-7" />
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
