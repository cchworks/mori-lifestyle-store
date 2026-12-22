import type { ProductFormInput } from "./schemas";

/** Shared by the schema and action tests. */
export const CAT = "0b7e3c4d-1a2b-4c3d-9e8f-112233445566";
export const VID = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b";

export const validInput = (over: Partial<ProductFormInput> = {}): ProductFormInput => ({
  name: " 櫻花晨光馬克杯 ",
  slug: "Sakura-Morning-Mug",
  categoryId: CAT,
  status: "draft",
  shortDescription: "",
  description: "",
  featuresText: "手工上釉\n\n  可微波  \n",
  specs: [{ label: "容量", value: "350ml" }],
  optionName: "顏色",
  tagNew: true,
  tagBestseller: false,
  featuredRank: "",
  tint: "sakura",
  artKind: "mug",
  artTone: "sakura",
  variants: [
    { id: VID, name: "粉色", sku: "mug-pink", price: "480", compareAtPrice: "", stock: "12", isDefault: true, isActive: true },
    { id: "", name: "白色", sku: "MUG-WHITE", price: "480", compareAtPrice: "560", stock: "0", isDefault: false, isActive: false },
  ],
  ...over,
});
