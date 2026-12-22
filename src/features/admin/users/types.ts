import type { OrderStatus } from "@/features/orders";
import type { UserRole } from "./schemas";

export interface AdminMember {
  id: string;
  email: string | null;
  displayName: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
  /** Paid, processing, shipped or delivered orders */
  orderCount: number;
  totalSpent: number;
}

export interface MemberOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
}
