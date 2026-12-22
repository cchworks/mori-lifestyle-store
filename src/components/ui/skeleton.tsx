import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Pastel shimmer placeholder. Decorative: wrap groups in an element with role="status". */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "rounded-md bg-[linear-gradient(90deg,var(--color-mochi-100)_0%,var(--color-sakura-50)_40%,var(--color-mochi-200)_60%,var(--color-mochi-100)_100%)] bg-size-[200%_100%] animate-shimmer",
        className,
      )}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="aspect-4/5 w-full rounded-lg" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-5 w-1/4" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div role="status" className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
      <span className="sr-only">{t.product.loadingProducts}</span>
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
