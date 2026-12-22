import { describe, expect, it, vi } from "vitest";
import { productVariants, products } from "./mock-data";
import {
  getProductBySlug,
  getRelatedProducts,
  listCategories,
  listProducts,
  listProductSlugs,
} from "./queries";
import { parseCatalogSearchParams } from "./schemas";

// `use cache` APIs only work inside Next.js; here they are no-ops.
vi.mock("next/cache", () => ({ cacheTag: () => {}, cacheLife: () => {} }));

const query = (raw: Record<string, string> = {}) => parseCatalogSearchParams(raw);

describe("mock catalog integrity", () => {
  it("every product has variants and exactly one default", () => {
    for (const p of products) {
      const vs = productVariants.filter((v) => v.productId === p.id);
      expect(vs.length, p.id).toBeGreaterThan(0);
      expect(vs.filter((v) => v.isDefault), p.id).toHaveLength(1);
      for (const v of vs) expect(v.stock, v.id).toBeGreaterThanOrEqual(0);
    }
  });

  it("variant ids and slugs are unique", () => {
    expect(new Set(productVariants.map((v) => v.id)).size).toBe(productVariants.length);
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
  });
});

describe("getProductBySlug", () => {
  it("derives price range, sale price and stock from variants", async () => {
    const bunny = await getProductBySlug("mochi-bunny-plush");
    expect(bunny).toMatchObject({ price: 880, priceMax: 1680, totalStock: 42, variantCount: 3 });
    expect(bunny?.compareAtPrice).toBeUndefined();

    const washi = await getProductBySlug("spring-garden-washi-tape");
    expect(washi).toMatchObject({ price: 180, compareAtPrice: 220, priceMax: 340 });
  });

  it("returns null for an unknown slug", async () => {
    expect(await getProductBySlug("nope")).toBeNull();
  });
});

describe("listProducts", () => {
  it("paginates 12 per page", async () => {
    const first = await listProducts(query());
    expect(first).toMatchObject({ total: products.length, page: 1, pageCount: 2 });
    expect(first.items).toHaveLength(12);
    expect((await listProducts(query({ page: "2" }))).items).toHaveLength(products.length - 12);
  });

  it("puts sold-out products last in recommended order", async () => {
    const all = (await listProducts(query({ page: "1" }))).items.concat((await listProducts(query({ page: "2" }))).items);
    const firstSoldOut = all.findIndex((p) => p.totalStock === 0);
    expect(all.slice(firstSoldOut).every((p) => p.totalStock === 0)).toBe(true);
  });

  it("filters by category, price range and stock", async () => {
    const scents = await listProducts(query({ category: "scents" }));
    expect(scents.items.every((p) => p.categorySlug === "scents")).toBe(true);
    expect(scents.total).toBe(3);

    const cheap = await listProducts(query({ price: "under-300" }));
    expect(cheap.items.every((p) => p.price < 300)).toBe(true);

    const inStock = await listProducts(query({ inStock: "1", category: "mugs-tableware" }));
    expect(inStock.items.map((p) => p.slug)).not.toContain("onigiri-rice-bowl");
  });

  it("ignores an unknown category instead of returning nothing", async () => {
    expect((await listProducts(query({ category: "does-not-exist" }))).total).toBe(products.length);
  });

  it.each([
    ["price-asc", (a: number, b: number) => a <= b, "price"],
    ["price-desc", (a: number, b: number) => a >= b, "price"],
    ["popular", (a: number, b: number) => a >= b, "soldCount"],
    ["rating", (a: number, b: number) => a >= b, "rating"],
  ] as const)("sorts by %s", async (sort, inOrder, field) => {
    const { items } = await listProducts(query({ sort }));
    for (let i = 1; i < items.length; i++) expect(inOrder(items[i - 1][field], items[i][field])).toBe(true);
  });

  it("sorts newest first by publish date", async () => {
    const { items } = await listProducts(query({ sort: "newest" }));
    expect(items[0].slug).toBe("peach-blossom-candle");
  });

  it("searches names, descriptions and variant names", async () => {
    expect((await listProducts(query({ q: "馬克杯" }))).items.map((p) => p.slug)).toEqual(
      expect.arrayContaining(["sakura-morning-mug", "clear-sky-mug"]),
    );
    // variant name only
    expect((await listProducts(query({ q: "抹茶綠" }))).items.map((p) => p.slug)).toContain("flower-field-pouch");
    // title match ranks first
    expect((await listProducts(query({ q: "蠟燭" }))).items[0].name).toContain("蠟燭");
    expect((await listProducts(query({ q: "不存在的東西" }))).total).toBe(0);
  });
});

describe("listCategories / related / slugs", () => {
  it("counts products per category", async () => {
    const cats = await listCategories();
    expect(cats.reduce((n, c) => n + c.productCount, 0)).toBe(products.length);
  });

  it("returns in-stock related products, same category first, never itself", async () => {
    const related = await getRelatedProducts("p-002");
    expect(related.map((p) => p.id)).not.toContain("p-002");
    expect(related[0].categorySlug).toBe("mugs-tableware");
    expect(related.every((p) => p.totalStock > 0)).toBe(true);
    expect(related.length).toBeLessThanOrEqual(4);
  });

  it("lists every slug for static params", async () => {
    expect(await listProductSlugs()).toHaveLength(products.length);
  });
});
