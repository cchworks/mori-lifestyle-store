import { describe, expect, it } from "vitest";
import { DEFAULT_CATALOG_QUERY, MAX_QUERY_LENGTH, parseCatalogSearchParams } from "./schemas";

describe("parseCatalogSearchParams", () => {
  it("returns defaults for empty params", () => {
    expect(parseCatalogSearchParams({})).toEqual({
      q: undefined,
      category: undefined,
      sort: "recommended",
      price: undefined,
      inStock: false,
      page: 1,
    });
    expect(DEFAULT_CATALOG_QUERY.sort).toBe("recommended");
  });

  it("parses valid params", () => {
    expect(
      parseCatalogSearchParams({ q: " 馬克杯 ", category: "scents", sort: "price-desc", price: "300-600", inStock: "1", page: "3" }),
    ).toEqual({ q: "馬克杯", category: "scents", sort: "price-desc", price: "300-600", inStock: true, page: 3 });
  });

  it("falls back to defaults for invalid values instead of throwing (?page=-1&sort=hack)", () => {
    const q = parseCatalogSearchParams({
      page: "-1",
      sort: "hack",
      price: "free",
      inStock: "yes",
      category: "../etc/passwd",
    });
    expect(q).toMatchObject({ page: 1, sort: "recommended", price: undefined, inStock: false, category: undefined });
  });

  it.each(["0", "1.5", "abc", "1000"])("rejects page=%s", (page) => {
    expect(parseCatalogSearchParams({ page }).page).toBe(1);
  });

  it("uses the first value of repeated params", () => {
    expect(parseCatalogSearchParams({ sort: ["newest", "popular"], page: ["2", "5"] })).toMatchObject({
      sort: "newest",
      page: 2,
    });
  });

  it("drops blank search text and caps long text", () => {
    expect(parseCatalogSearchParams({ q: "   " }).q).toBeUndefined();
    expect(parseCatalogSearchParams({ q: "杯".repeat(80) }).q).toHaveLength(MAX_QUERY_LENGTH);
  });
});
