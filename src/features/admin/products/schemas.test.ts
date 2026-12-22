import { describe, expect, it } from "vitest";
import { addImageSchema, listParamsSchema, productFormSchema, toSavePayload, type ProductFormInput } from "./schemas";
import { CAT, VID, validInput } from "./test-fixtures";

const PID = "11111111-2222-4333-8444-555555555555";

const issues = (input: ProductFormInput) => {
  const r = productFormSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("productFormSchema", () => {
  it("parses form strings into the save payload", () => {
    const parsed = productFormSchema.parse(validInput());
    expect(parsed.slug).toBe("sakura-morning-mug");
    expect(parsed.name).toBe("櫻花晨光馬克杯");
    expect(parsed.featuresText).toEqual(["手工上釉", "可微波"]);
    expect(parsed.variants[0]).toMatchObject({ sku: "MUG-PINK", price: 480, compareAtPrice: null, stock: 12 });
    expect(parsed.variants[1]).toMatchObject({ compareAtPrice: 560, stock: 0 });
  });

  it("re-parses its own raw input on the server (validate twice)", () => {
    const input = validInput();
    expect(productFormSchema.safeParse(structuredClone(input)).success).toBe(true);
  });

  it("requires exactly one active default variant", () => {
    const [a, b] = validInput().variants as [ProductFormInput["variants"][number], ProductFormInput["variants"][number]];
    expect(issues(validInput({ variants: [{ ...a, isDefault: false }, b] }))).toContain("variants");
    expect(issues(validInput({ variants: [a, { ...b, isDefault: true }] }))).toContain("variants");
    expect(issues(validInput({ variants: [{ ...a, isActive: false }, b] }))).toContain("variants");
  });

  it("rejects duplicate SKUs (case-insensitive) and compare prices not above the price", () => {
    const [a, b] = validInput().variants as [ProductFormInput["variants"][number], ProductFormInput["variants"][number]];
    expect(issues(validInput({ variants: [a, { ...b, sku: "MUG-pink" }] }))).toContain("variants.1.sku");
    expect(issues(validInput({ variants: [a, { ...b, compareAtPrice: "480" }] }))).toContain("variants.1.compareAtPrice");
  });

  it.each([
    ["slug", { slug: "櫻花" }],
    ["slug", { slug: "a--b" }],
    ["categoryId", { categoryId: "" }],
    ["featuredRank", { featuredRank: "0" }],
    ["name", { name: "  " }],
  ] as const)("rejects a bad %s", (path, over) => {
    expect(issues(validInput(over))).toContain(path);
  });

  it.each(["", "-1", "1.5", "abc", "1000001"])("rejects price %j", (price) => {
    const [a] = validInput().variants as [ProductFormInput["variants"][number]];
    expect(issues(validInput({ variants: [{ ...a, price }] }))).toContain("variants.0.price");
  });

  it("caps variants at 20 and needs at least one", () => {
    const [a] = validInput().variants as [ProductFormInput["variants"][number]];
    expect(issues(validInput({ variants: [] }))).toContain("variants");
    const many = Array.from({ length: 21 }, (_, i) => ({ ...a, id: "", sku: `SKU-${i}`, isDefault: i === 0 }));
    expect(issues(validInput({ variants: many }))).toContain("variants");
  });
});

describe("toSavePayload", () => {
  it("maps to admin_save_product's snake_case arguments, omitting ids of new variants", () => {
    const payload = toSavePayload(productFormSchema.parse(validInput({ tagBestseller: true, featuredRank: "3" })));
    expect(payload.p_product).toEqual({
      category_id: CAT,
      slug: "sakura-morning-mug",
      name: "櫻花晨光馬克杯",
      short_description: "",
      description: "",
      status: "draft",
      tags: ["new", "bestseller"],
      option_name: "顏色",
      tint: "sakura",
      art: { kind: "mug", tone: "sakura" },
      features: ["手工上釉", "可微波"],
      specs: [{ label: "容量", value: "350ml" }],
      featured_rank: 3,
    });
    expect(payload.p_variants[0]).toEqual({
      id: VID,
      sku: "MUG-PINK",
      name: "粉色",
      price: 480,
      compare_at_price: null,
      is_default: true,
      is_active: true,
    });
    // existing variants never send stock (only admin_adjust_inventory changes it); new ones send the initial stock
    expect(payload.p_variants[0]).not.toHaveProperty("stock_quantity");
    expect(payload.p_variants[1]).not.toHaveProperty("id");
    expect(payload.p_variants[1]).toMatchObject({ stock_quantity: 0 });
  });
});

describe("listParamsSchema", () => {
  it("falls back to defaults instead of throwing", () => {
    expect(listParamsSchema.parse({ q: "x".repeat(100), status: "deleted", category: "nope", page: "-3" })).toEqual({ q: "", status: "", category: "", page: 1 });
    expect(listParamsSchema.parse({ q: " 杯 ", status: "active", category: CAT, page: "2" })).toEqual({ q: "杯", status: "active", category: CAT, page: 2 });
  });
});

describe("addImageSchema", () => {
  const ok = { productId: PID, storagePath: `${PID}/${VID}.webp`, alt: "杯子正面", width: 1200, height: 1500 };
  it("accepts a path inside the product's own folder", () => {
    expect(addImageSchema.safeParse(ok).success).toBe(true);
  });
  it.each([
    `${CAT}/${VID}.webp`,
    `${PID}/${VID}.gif`,
    `${PID}/../${VID}.webp`,
    `${PID}/${VID}.webp/x`,
  ])("rejects path %s", (storagePath) => {
    expect(addImageSchema.safeParse({ ...ok, storagePath }).success).toBe(false);
  });
  it("requires alt text", () => {
    expect(addImageSchema.safeParse({ ...ok, alt: "  " }).success).toBe(false);
  });
});
