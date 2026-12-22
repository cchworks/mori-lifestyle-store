import { describe, expect, it } from "vitest";
import { parseCatalogSearchParams } from "../schemas";
import { buildCatalogHref, clearFilters, hasActiveFilters } from "./href";

const products = { pathname: "/products" };
const category = { pathname: "/categories/scents", categoryInPath: true };
const search = { pathname: "/search", isSearchPage: true };

describe("buildCatalogHref", () => {
  it("omits defaults so URLs stay canonical", () => {
    expect(buildCatalogHref(products, parseCatalogSearchParams({}))).toBe("/products");
  });

  it("serialises filters, sort and page", () => {
    const q = parseCatalogSearchParams({ category: "scents", price: "600-1000", inStock: "1", sort: "newest" });
    expect(buildCatalogHref(products, q, { page: 2 })).toBe(
      "/products?category=scents&price=600-1000&inStock=1&sort=newest&page=2",
    );
  });

  it("resets to page 1 when a filter changes", () => {
    const q = parseCatalogSearchParams({ page: "3" });
    expect(buildCatalogHref(products, q, { sort: "popular" })).toBe("/products?sort=popular");
  });

  it("keeps the category in the path on category pages", () => {
    const q = { ...parseCatalogSearchParams({}), category: "scents" };
    expect(buildCatalogHref(category, q, { price: "under-300" })).toBe("/categories/scents?price=under-300");
  });

  it("keeps the search text on the search page and encodes it", () => {
    const q = parseCatalogSearchParams({ q: "香氛 蠟燭" });
    expect(buildCatalogHref(search, q, { sort: "price-asc" })).toBe("/search?q=%E9%A6%99%E6%B0%9B+%E8%A0%9F%E7%87%AD&sort=price-asc");
  });
});

describe("hasActiveFilters / clearFilters", () => {
  it("ignores route-defined params", () => {
    expect(hasActiveFilters(category, { ...parseCatalogSearchParams({}), category: "scents" })).toBe(false);
    expect(hasActiveFilters(search, parseCatalogSearchParams({ q: "杯" }))).toBe(false);
    expect(hasActiveFilters(products, parseCatalogSearchParams({ inStock: "1" }))).toBe(true);
  });

  it("clears filters but keeps the search text on /search", () => {
    const q = parseCatalogSearchParams({ q: "杯", price: "under-300", inStock: "1", sort: "rating" });
    expect(buildCatalogHref(search, q, clearFilters(search))).toBe("/search?q=%E6%9D%AF&sort=rating");
  });
});
