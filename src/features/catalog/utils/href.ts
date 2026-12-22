import { DEFAULT_CATALOG_QUERY, type CatalogQuery } from "../schemas";

/** Where a product list lives; decides which params are part of the URL path. */
export interface CatalogScope {
  pathname: string;
  /** /categories/[slug]: the category is in the path, never in the query string */
  categoryInPath?: boolean;
  /** /search: the search text defines the page, so it is not a removable filter */
  isSearchPage?: boolean;
}

/**
 * Builds a list URL from the current query plus overrides. Defaults are left
 * out so URLs stay short and canonical; any change resets to page 1 unless
 * the override sets `page` itself.
 */
export function buildCatalogHref(scope: CatalogScope, current: CatalogQuery, overrides: Partial<CatalogQuery> = {}): string {
  const next: CatalogQuery = { ...current, page: 1, ...overrides };
  const params = new URLSearchParams();

  if (next.q) params.set("q", next.q);
  if (next.category && !scope.categoryInPath) params.set("category", next.category);
  if (next.price) params.set("price", next.price);
  if (next.inStock) params.set("inStock", "1");
  if (next.sort !== DEFAULT_CATALOG_QUERY.sort) params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));

  const qs = params.toString();
  return qs ? `${scope.pathname}?${qs}` : scope.pathname;
}

/** Query with every user-removable filter cleared (keeps sort and route-defined params). */
export function clearFilters(scope: CatalogScope): Partial<CatalogQuery> {
  return {
    price: undefined,
    inStock: false,
    ...(scope.categoryInPath ? {} : { category: undefined }),
    ...(scope.isSearchPage ? {} : { q: undefined }),
  };
}

export function hasActiveFilters(scope: CatalogScope, query: CatalogQuery): boolean {
  return Boolean(
    query.price ||
      query.inStock ||
      (query.category && !scope.categoryInPath) ||
      (query.q && !scope.isSearchPage),
  );
}
