import { describe, expect, it } from "vitest";
import { categoryFormSchema, categoryListParamsSchema, toCategoryPayload, type CategoryFormInput } from "./schemas";

const valid = (over: Partial<CategoryFormInput> = {}): CategoryFormInput => ({
  name: " 居家生活 ",
  slug: "Home-Living",
  nameJp: "くらし",
  description: "",
  icon: "home",
  tint: "sora",
  isActive: true,
  ...over,
});
const paths = (input: CategoryFormInput) => {
  const r = categoryFormSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("categoryFormSchema", () => {
  it("normalises and maps to admin_save_category's keys", () => {
    expect(toCategoryPayload(categoryFormSchema.parse(valid()))).toEqual({
      slug: "home-living",
      name: "居家生活",
      name_jp: "くらし",
      icon_key: "home",
      tint: "sora",
      description: "",
      is_active: true,
    });
  });

  it.each([
    ["name", { name: "" }],
    ["name", { name: "字".repeat(41) }],
    ["slug", { slug: "居家" }],
    ["nameJp", { nameJp: "あ".repeat(21) }],
    ["description", { description: "x".repeat(201) }],
  ] as const)("rejects a bad %s", (path, over) => {
    expect(paths(valid(over))).toContain(path);
  });

  it("only accepts the storefront's icons and tints", () => {
    expect(paths({ ...valid(), icon: "rocket" } as unknown as CategoryFormInput)).toContain("icon");
    expect(paths({ ...valid(), tint: "red" } as unknown as CategoryFormInput)).toContain("tint");
  });
});

describe("categoryListParamsSchema", () => {
  it("falls back to defaults", () => {
    expect(categoryListParamsSchema.parse({ status: "gone", page: "0" })).toEqual({ q: "", status: "", page: 1 });
    expect(categoryListParamsSchema.parse({ q: "香", status: "inactive", page: "2" })).toEqual({ q: "香", status: "inactive", page: 2 });
  });
});
