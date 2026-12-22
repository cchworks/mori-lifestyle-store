import { X } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import type { CatalogQuery } from "../schemas";
import type { Category } from "../types";
import { buildCatalogHref, clearFilters, hasActiveFilters, type CatalogScope } from "../utils/href";

interface ActiveFiltersProps {
  scope: CatalogScope;
  query: CatalogQuery;
  categories: readonly Category[];
}

/** Removable chips for every active filter, plus 「清除篩選條件」. */
export function ActiveFilters({ scope, query, categories }: ActiveFiltersProps) {
  if (!hasActiveFilters(scope, query)) return null;

  const chips: { label: string; href: string }[] = [];
  if (query.q && !scope.isSearchPage)
    chips.push({ label: t.catalog.searchChip(query.q), href: buildCatalogHref(scope, query, { q: undefined }) });
  if (query.category && !scope.categoryInPath) {
    const name = categories.find((c) => c.slug === query.category)?.name;
    if (name) chips.push({ label: name, href: buildCatalogHref(scope, query, { category: undefined }) });
  }
  if (query.price)
    chips.push({ label: t.catalog.priceRanges[query.price], href: buildCatalogHref(scope, query, { price: undefined }) });
  if (query.inStock) chips.push({ label: t.catalog.inStockOnly, href: buildCatalogHref(scope, query, { inStock: false }) });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <h3 className="sr-only">{t.catalog.activeFilters}</h3>
      <ul className="contents">
        {chips.map((c) => (
          <li key={c.label}>
            <Link
              href={c.href}
              scroll={false}
              aria-label={t.catalog.removeFilter(c.label)}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink-800 bg-surface py-1 pr-2 pl-3 text-body-sm font-bold whitespace-nowrap text-fg-strong shadow-sticker transition-[translate] hover:-translate-y-px"
            >
              {c.label}
              <X className="size-4" strokeWidth={2.8} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={buildCatalogHref(scope, query, clearFilters(scope))}
        scroll={false}
        className="px-2 text-body-sm font-bold whitespace-nowrap text-primary underline-offset-4 hover:underline"
      >
        {t.catalog.clearFilters}
      </Link>
    </div>
  );
}
