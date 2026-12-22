import { describe, expect, it, vi } from "vitest";
import { niceMax } from "./dashboard/components/revenue-chart";
import { fromAdminDbError } from "./errors";
import { buildAdminHref } from "./table/pagination";
import { pageCount, pageRange, toIlikePattern } from "./table/params";

describe("toIlikePattern", () => {
  it("wraps a cleaned search term", () => {
    expect(toIlikePattern(" 馬克杯 ")).toBe("%馬克杯%");
  });
  it("strips PostgREST filter syntax so search cannot change the query", () => {
    expect(toIlikePattern("a,b)or(id.eq.1")).toBe("%a b or id.eq.1%");
    expect(toIlikePattern("100%*\\")).toBe("%100%");
    expect(toIlikePattern(" ,() ")).toBeNull();
  });
});

describe("paging helpers", () => {
  it("computes ranges and page counts", () => {
    expect(pageRange(1)).toEqual({ from: 0, to: 19 });
    expect(pageRange(3)).toEqual({ from: 40, to: 59 });
    expect(pageCount(0)).toBe(1);
    expect(pageCount(41)).toBe(3);
  });

  it("builds hrefs without empty params or page 1", () => {
    expect(buildAdminHref("/admin/products", { q: "", status: "active", page: 1 })).toBe("/admin/products?status=active");
    expect(buildAdminHref("/admin/products", { q: "杯", page: 2 })).toBe("/admin/products?q=%E6%9D%AF&page=2");
    expect(buildAdminHref("/admin/products", {})).toBe("/admin/products");
  });
});

describe("niceMax", () => {
  it.each([
    [0, 1000],
    [1, 1],
    [1280, 2000],
    [4999, 5000],
    [5001, 10000],
    [10000, 10000],
  ])("niceMax(%i) = %i", (value, expected) => {
    expect(niceMax(value)).toBe(expected);
  });
});

describe("fromAdminDbError", () => {
  it("maps MORI_* errors and privilege refusals", () => {
    expect(fromAdminDbError("x", { message: "MORI_SKU_TAKEN" }).code).toBe("SKU_TAKEN");
    expect(fromAdminDbError("x", { code: "42501", message: "permission denied for table products" }).code).toBe("FORBIDDEN");
  });
  it("never surfaces unknown DB text", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = fromAdminDbError("x", { code: "XX000", message: "internal detail" });
    expect(r.code).toBe("UNKNOWN");
    expect(r.message).not.toContain("internal");
  });
});
