import { Check, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Rating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import type { ProductDetail } from "../types";
import { getProductBadges } from "./product-card";
import { ProductGallery } from "./product-gallery";
import { PurchasePanel } from "./purchase-panel";

/** Product page body. Server Component; only <PurchasePanel> is interactive. */
export function ProductDetailView({ product }: { product: ProductDetail }) {
  const badges = getProductBadges(product);

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: t.nav.home, href: "/" },
          { label: product.category.name, href: `/categories/${product.category.slug}` },
          { label: product.name },
        ]}
      />

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:gap-14">
        {/* Gallery — photos from Storage, or the illustration when there are none */}
        <div className="md:sticky md:top-28 md:self-start">
          <ProductGallery product={product} dimmed={product.totalStock <= 0}>
            {badges.length > 0 && (
              <div className="absolute top-4 left-4 flex flex-col items-start gap-2">
                {badges.map((b, i) => (
                  <Badge key={b.label} tone={b.tone} sticker className={i === 0 ? "-rotate-3" : "rotate-2"}>
                    {b.label}
                  </Badge>
                ))}
              </div>
            )}
          </ProductGallery>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="font-display text-caption font-extrabold tracking-[0.06em] text-fg-subtle">
              {product.category.name}
            </p>
            <h1 className="text-h1 font-extrabold">{product.name}</h1>
            <Rating value={product.rating} count={product.reviewCount} size="md" />
            {product.blurb && <p className="text-body-lg text-fg-muted">{product.blurb}</p>}
          </div>

          <PurchasePanel product={product} />

          <section aria-labelledby="pdp-shipping" className="rounded-xl bg-matcha-50 p-5">
            <h2 id="pdp-shipping" className="flex items-center gap-2 font-display text-body font-extrabold text-matcha-900">
              <Truck className="size-5" aria-hidden strokeWidth={2.4} />
              {t.pdp.shippingTitle}
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-body-sm text-matcha-900">
              {t.pdp.shippingItems.map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="mt-1 size-4 shrink-0" aria-hidden strokeWidth={3} />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <ProductInfoSections product={product} />
    </div>
  );
}

function ProductInfoSections({ product }: { product: ProductDetail }) {
  const hasFeatures = (product.features?.length ?? 0) > 0;
  const hasSpecs = (product.specs?.length ?? 0) > 0;
  if (!product.description && !hasFeatures && !hasSpecs) return null;

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 border-t-2 border-dashed border-line pt-10 md:grid-cols-2 md:gap-10">
      <div className="flex flex-col gap-8">
        {product.description && (
          <section aria-labelledby="pdp-description" className="flex flex-col gap-3">
            <h2 id="pdp-description" className="text-h3 font-extrabold">
              {t.pdp.description}
            </h2>
            <p className="text-body text-fg">{product.description}</p>
          </section>
        )}
        {hasFeatures && (
          <section aria-labelledby="pdp-features" className="flex flex-col gap-3">
            <h2 id="pdp-features" className="text-h3 font-extrabold">
              {t.pdp.features}
            </h2>
            <ul className="flex flex-col gap-2">
              {product.features?.map((f) => (
                <li key={f} className="flex gap-2.5 text-body">
                  <span aria-hidden className="mt-2.5 size-2 shrink-0 rounded-full bg-sakura-400" />
                  {f}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {hasSpecs && (
        <section aria-labelledby="pdp-specs" className="flex flex-col gap-3">
          <h2 id="pdp-specs" className="text-h3 font-extrabold">
            {t.pdp.specs}
          </h2>
          <dl className="overflow-hidden rounded-xl bg-surface shadow-soft">
            {product.specs?.map((s) => (
              <div key={s.label} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-line px-5 py-3.5 last:border-b-0">
                <dt className="text-body-sm font-bold whitespace-nowrap text-fg-muted">{s.label}</dt>
                <dd className="text-body-sm text-fg">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}

/** App Shell for product pages that were not prerendered (same grid as the view). */
export function ProductDetailSkeleton() {
  return (
    <div role="status" className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:gap-14">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="aspect-4/5 rounded-xl" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-24 rounded-full" />
        <Skeleton className="h-10 w-4/5 rounded-lg" />
        <Skeleton className="h-5 w-3/5 rounded-full" />
        <Skeleton className="mt-4 h-8 w-32 rounded-lg" />
        <Skeleton className="mt-4 h-14 w-full rounded-full" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    </div>
  );
}
