import type { OrderDetail, OrderStatus } from "@/features/orders";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  customerName: string | null;
  email: string | null;
  recipient: string | null;
  createdAt: string;
}

export interface AdminStatusEvent {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  /** Admin's display name, 顧客 for the buyer, null for the system (expiry) */
  by: { kind: "customer" } | { kind: "staff"; name: string } | { kind: "system" };
  createdAt: string;
}

export interface AdminOrderDetail extends Omit<OrderDetail, "history"> {
  userId: string;
  customerName: string | null;
  email: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  history: AdminStatusEvent[];
}
