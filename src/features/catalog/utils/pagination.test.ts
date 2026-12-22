import { describe, expect, it } from "vitest";
import { getPageItems, paginate } from "./pagination";

describe("getPageItems", () => {
  it("returns nothing for a single page", () => {
    expect(getPageItems(1, 1)).toEqual([]);
  });

  it("lists every page when there are 7 or fewer", () => {
    expect(getPageItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it.each([
    [1, [1, 2, 3, 4, 5, "ellipsis-end", 12]],
    [6, [1, "ellipsis-start", 5, 6, 7, "ellipsis-end", 12]],
    [12, [1, "ellipsis-start", 8, 9, 10, 11, 12]],
  ] as const)("page %i of 12", (page, expected) => {
    expect(getPageItems(page, 12)).toEqual(expected);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);

  it("slices the requested page", () => {
    expect(paginate(items, 2, 12)).toEqual({
      items: items.slice(12, 24),
      total: 25,
      page: 2,
      pageCount: 3,
      pageSize: 12,
    });
  });

  it("clamps out-of-range pages", () => {
    expect(paginate(items, 99, 12).page).toBe(3);
    expect(paginate(items, 99, 12).items).toEqual([25]);
    expect(paginate(items, 0, 12).page).toBe(1);
  });

  it("reports one page for an empty list", () => {
    expect(paginate([], 1, 12)).toMatchObject({ items: [], total: 0, page: 1, pageCount: 1 });
  });
});
