import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import { listCategories, listProducts } from "../queries";
import { SORT_OPTIONS, parseCatalogSearchParams, type CatalogQuery, type RawSearchParams } from "../schemas";
import { buildCatalogHref, clearFilters, hasActiveFilters, type CatalogScope } from "../utils/href";
import { ActiveFilters } from "./active-filters";
import { FilterPanel } from "./filter-panel";
import { Pagination } from "./pagination";
import { ProductGrid } from "./product-grid";
import { SortSelect } from "./sort-select";

interface CatalogListingProps {
  scope: CatalogScope;
  query: CatalogQuery;
  /** Shown when nothing matches and no filter is active (filtered results get a generic message). */
  emptyState?: React.ReactNode;
}

/** Filters + toolbar + grid + pagination for /products, /categories/[slug] and /search. */
export async function CatalogListing({ scope, query, emptyState }: CatalogListingProps) {
  const [result, categories] = await Promise.all([listProducts(query), listCategories()]);
  const filtered = hasActiveFilters(scope, query);
  const sortOptions = SORT_OPTIONS.map((value) => ({
    value,
    label: t.catalog.sortOptions[value],
    href: buildCatalogHref(scope, query, { sort: value }),
  }));

  const filters = <FilterPanel scope={scope} query={query} categories={categories} />;

  return (
    <CatalogFrame
      filters={filters}
      filterCount={Number(Boolean(query.price)) + Number(query.inStock) + Number(Boolean(query.category && !scope.categoryInPath))}
      toolbar={
        <>
          <p className="text-body-sm font-bold text-fg-muted" aria-live="polite">
            {t.catalog.resultCount(result.total)}
          </p>
          <SortSelect value={query.sort} options={sortOptions} />
        </>
      }
    >
      <ActiveFilters scope={scope} query={query} categories={categories} />

      {result.total === 0 ? (
        filtered || !emptyState ? (
          <EmptyState
            mood="confused"
            title={t.catalog.emptyTitle}
            description={t.catalog.emptyBody}
            action={
              <Link
                href={buildCatalogHref(scope, query, clearFilters(scope))}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                {t.catalog.clearFilters}
              </Link>
            }
          />
        ) : (
          emptyState
        )
      ) : (
        <>
          <ProductGrid products={result.items} />
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            hrefFor={(page) => buildCatalogHref(scope, query, { page })}
          />
        </>
      )}
    </CatalogFrame>
  );
}

/** Loading state with the exact frame of the loaded listing (no layout shift). */
export function CatalogListingSkeleton() {
  return (
    <CatalogFrame
      filters={
        <div className="flex flex-col gap-3">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded-full" />
          ))}
        </div>
      }
      filterCount={0}
      toolbar={
        <>
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-11 w-52 rounded-full" />
        </>
      }
    >
      <ProductGridSkeleton count={8} />
    </CatalogFrame>
  );
}

interface CatalogFrameProps {
  filters: React.ReactNode;
  filterCount: number;
  toolbar: React.ReactNode;
  children: React.ReactNode;
}

function CatalogFrame({ filters, filterCount, toolbar, children }: CatalogFrameProps) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
      {/* Desktop: sticky sidebar */}
      <aside aria-label={t.catalog.filtersLabel} className="hidden lg:block">
        <div className="sticky top-28">{filters}</div>
      </aside>

      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">{toolbar}</div>

        {/* Mobile / tablet: native disclosure — accessible and works without JS */}
        <details className="group rounded-xl bg-surface shadow-soft lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-5 py-3.5 font-display font-extrabold text-fg-strong [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="size-5" strokeWidth={2.4} aria-hidden />
              {t.catalog.filters}
              {filterCount > 0 && (
                <span className="grid size-6 place-items-center rounded-full bg-primary text-caption text-on-primary">
                  {filterCount}
                </span>
              )}
            </span>
            <span aria-hidden className="text-fg-muted transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <div className="border-t-2 border-dashed border-line px-3 pt-4 pb-5">{filters}</div>
        </details>

        {children}
      </div>
    </div>
  );
}

interface CatalogListingFromParamsProps extends Omit<CatalogListingProps, "query"> {
  searchParams: Promise<RawSearchParams>;
  /** Params defined by the route itself, e.g. `{ category }` on /categories/[slug] */
  fixed?: Partial<CatalogQuery>;
}

/** Awaits the request's search params — render it inside <Suspense> so the page shell stays static. */
export async function CatalogListingFromParams({ searchParams, fixed, ...props }: CatalogListingFromParamsProps) {
  const query = { ...parseCatalogSearchParams(await searchParams), ...fixed };
  return <CatalogListing {...props} query={query} />;
}
