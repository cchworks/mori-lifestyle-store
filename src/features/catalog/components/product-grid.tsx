import type { ProductSummary } from "../types";
import { ProductCard } from "./product-card";

/** Same column rhythm as ProductGridSkeleton, so loading → loaded never shifts. */
export function ProductGrid({ products, label }: { products: readonly ProductSummary[]; label?: string }) {
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <li key={p.id} className="flex">
          <ProductCard product={p} className="w-full" />
        </li>
      ))}
    </ul>
  );
}
