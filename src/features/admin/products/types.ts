import type { ProductStatus } from "./schemas";

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  categoryName: string;
  priceMin: number | null;
  priceMax: number | null;
  totalStock: number;
  variantCount: number;
  cover: { url: string; alt: string } | null;
  updatedAt: string;
}

export interface AdminImage {
  id: string;
  url: string;
  storagePath: string;
  alt: string;
  sortOrder: number;
}

export interface AdminVariant {
  id: string;
  name: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  isDefault: boolean;
  isActive: boolean;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  status: ProductStatus;
  shortDescription: string;
  description: string;
  features: string[];
  specs: { label: string; value: string }[];
  optionName: string;
  tags: string[];
  featuredRank: number | null;
  tint: string;
  art: { kind: string; tone: string };
  variants: AdminVariant[];
  images: AdminImage[];
  updatedAt: string;
}

export interface CategoryOption {
  id: string;
  name: string;
  isActive: boolean;
}
