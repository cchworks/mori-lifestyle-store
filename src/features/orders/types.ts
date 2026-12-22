import type { ProductRow } from "@/features/catalog/types";
import type { Database } from "@/types/database";

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type ShippingMethod = Database["public"]["Enums"]["shipping_method"];

/** orders.shipping_address snapshot, written by place_order. */
export type ShippingSnapshot =
  | {
      type: "home_delivery";
      recipientName: string;
      phone: string;
      postalCode: string;
      city: string;
      district: string;
      addressLine: string;
    }
  | { type: "convenience_store"; recipientName: string; phone: string; storeName: string };

export interface OrderListItem {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  createdAt: string;
  expiresAt: string;
  /** First items, for the card thumbnails */
  previews: { name: string; tint: ProductRow["tint"]; art: ProductRow["art"] }[];
}

export interface OrderLine {
  id: string;
  variantId: string;
  productSlug: string;
  productName: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  tint: ProductRow["tint"];
  art: ProductRow["art"];
}

export interface OrderStatusEvent {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  total: number;
  couponCode: string | null;
  shippingMethod: ShippingMethod;
  shipping: ShippingSnapshot | null;
  customerNote: string | null;
  paymentReference: string | null;
  cancelReason: string | null;
  trackingNumber: string | null;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  lines: OrderLine[];
  history: OrderStatusEvent[];
}
