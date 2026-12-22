import type { CategoryIconKey } from "@/components/illustrations/category-icons";
import type { MediaTint } from "@/features/catalog/types";

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  nameJp: string;
  description: string;
  icon: CategoryIconKey;
  tint: MediaTint;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
  updatedAt: string;
}
