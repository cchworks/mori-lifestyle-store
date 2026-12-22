import type { ProductStatus } from "../products/schemas";
import type { InventoryReason } from "./schemas";

export interface InventoryRow {
  variantId: string;
  productId: string;
  productName: string;
  productStatus: ProductStatus;
  variantName: string;
  sku: string;
  stock: number;
  isActive: boolean;
  variantCount: number;
}

export interface AdjustmentRow {
  id: number;
  createdAt: string;
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  reason: InventoryReason;
  delta: number;
  note: string;
  orderNumber: string | null;
  by: string | null;
}
