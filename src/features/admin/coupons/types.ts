import type { DiscountType } from "./schemas";

export interface AdminCoupon {
  id: string;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minSubtotal: number;
  usageLimit: number | null;
  usageCount: number;
  perUserLimit: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  /** Orders that reference the coupon (any status): the code is locked once > 0 */
  orderCount: number;
}
