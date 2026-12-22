import { Check } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PRICE_RANGE_KEYS, type CatalogQuery } from "../schemas";
import type { Category } from "../types";
import { buildCatalogHref, type CatalogScope } from "../utils/href";

interface FilterPanelProps {
  scope: CatalogScope;
  query: CatalogQuery;
  categories: readonly Category[];
  className?: string;
}

/**
 * Filters are plain links (Server Component): they work before hydration,
 * can be opened in a new tab, and the URL is the single source of state.
 */
export function FilterPanel({ scope, query, categories, className }: FilterPanelProps) {
  const href = (overrides: Partial<CatalogQuery>) => buildCatalogHref(scope, query, overrides);

  return (
    <div className={cn("flex flex-col gap-7", className)}>
      {!scope.categoryInPath && (
        <FilterGroup title={t.catalog.category}>
          <FilterLink href={href({ category: undefined })} active={!query.category}>
            {t.catalog.allCategories}
          </FilterLink>
          {categories.map((c) => (
            <FilterLink key={c.slug} href={href({ category: c.slug })} active={query.category === c.slug} count={c.productCount}>
              {c.name}
            </FilterLink>
          ))}
        </FilterGroup>
      )}

      <FilterGroup title={t.catalog.price}>
        <FilterLink href={href({ price: undefined })} active={!query.price}>
          {t.catalog.anyPrice}
        </FilterLink>
        {PRICE_RANGE_KEYS.map((key) => (
          <FilterLink key={key} href={href({ price: key })} active={query.price === key}>
            {t.catalog.priceRanges[key]}
          </FilterLink>
        ))}
      </FilterGroup>

      <FilterGroup title={t.catalog.availability}>
        <Link
          href={href({ inStock: !query.inStock })}
          role="checkbox"
          aria-checked={query.inStock}
          scroll={false}
          className="group flex items-center gap-3 rounded-full py-1.5 text-body-sm font-bold text-fg"
        >
          <span
            className={cn(
              "grid size-6 place-items-center rounded-sm border-2 transition-colors",
              query.inStock ? "border-primary bg-primary text-on-primary" : "border-ink-400 bg-surface group-hover:border-primary",
            )}
          >
            {query.inStock && <Check className="size-4" strokeWidth={3.5} aria-hidden />}
          </span>
          {t.catalog.inStockOnly}
        </Link>
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-display text-body-sm font-extrabold text-fg-muted">{title}</h3>
      <ul className="flex flex-col gap-0.5">{children}</ul>
    </section>
  );
}

function FilterLink({
  href,
  active,
  count,
  children,
}: {
  href: string;
  active: boolean;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "true" : undefined}
        className={cn(
          "flex items-center justify-between gap-3 rounded-full px-3 py-2 text-body-sm transition-colors",
          active ? "bg-primary-soft font-bold text-fg-strong" : "text-fg hover:bg-surface-muted",
        )}
      >
        <span className="whitespace-nowrap">{children}</span>
        {count != null && <span className="text-caption text-fg-subtle tabular-nums">{count}</span>}
      </Link>
    </li>
  );
}
