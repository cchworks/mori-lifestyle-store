import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { QuickAddButton } from "@/features/cart";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { t } from "@/lib/i18n";
import { discountZhe } from "@/lib/money";
import { cn } from "@/lib/utils";
import { LOW_STOCK_THRESHOLD, type ProductSummary } from "../types";
import { ProductMedia } from "./product-media";

export function productHref(p: Pick<ProductSummary, "slug">) {
  return `/products/${p.slug}`;
}

/** Up to two badges, in priority order, so media never gets cluttered. */
export function getProductBadges(p: ProductSummary) {
  const badges: { label: string; tone: "sakura" | "yuzu" | "fuji" | "ink" }[] = [];
  if (p.totalStock <= 0) badges.push({ label: t.product.outOfStock, tone: "ink" });
  if (p.compareAtPrice && p.compareAtPrice > p.price)
    badges.push({ label: t.product.discountBadge(discountZhe(p.price, p.compareAtPrice)), tone: "yuzu" });
  if (p.isNew) badges.push({ label: t.product.newBadge, tone: "fuji" });
  if (p.isBestseller) badges.push({ label: t.product.bestSellerBadge, tone: "sakura" });
  return badges.slice(0, 2);
}

interface ProductCardProps {
  product: ProductSummary;
  className?: string;
}

/**
 * Whole card is clickable via a stretched link on the title (one tab stop,
 * proper link semantics); wishlist / quick-add sit above it with z-10.
 */
export function ProductCard({ product, className }: ProductCardProps) {
  const soldOut = product.totalStock <= 0;
  const lowStock = !soldOut && product.totalStock <= LOW_STOCK_THRESHOLD;
  const badges = getProductBadges(product);

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-3 transition-[translate] duration-300 ease-soft hover:-translate-y-1",
        className,
      )}
    >
      <ProductMedia
        product={product}
        dimmed={soldOut}
        className="transition-shadow duration-300 group-hover:shadow-lift"
      >
        {badges.length > 0 && (
          <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            {badges.map((b, i) => (
              <Badge key={b.label} tone={b.tone} size="sm" sticker className={i === 0 ? "-rotate-3" : "rotate-2"}>
                {b.label}
              </Badge>
            ))}
          </div>
        )}
        <WishlistButton productId={product.id} productName={product.name} className="absolute top-2.5 right-2.5 z-10" />
        {lowStock && (
          <p className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-2.5 py-1 text-caption font-bold text-sakura-800 backdrop-blur-sm">
            {t.product.lowStock(product.totalStock)}
          </p>
        )}
        <div className="absolute right-2.5 bottom-2.5 z-10">
          {product.variantCount > 1 ? (
            <Link
              href={productHref(product)}
              tabIndex={-1}
              aria-hidden
              className="grid h-11 place-items-center rounded-full border-2 border-ink-800 bg-surface px-3.5 font-display text-caption font-extrabold tracking-normal text-fg-strong normal-case shadow-sticker transition-[translate] hover:-translate-y-px"
            >
              {t.product.styles(product.variantCount)}
            </Link>
          ) : (
            <QuickAddButton product={product} />
          )}
        </div>
      </ProductMedia>

      <div className="flex flex-col gap-1 px-1">
        <p className="text-caption font-bold tracking-[0.06em] text-fg-subtle uppercase">
          {product.categoryName}
        </p>
        <h3 className="font-display text-body font-bold leading-snug text-fg-strong">
          <Link
            href={productHref(product)}
            className="line-clamp-2 decoration-sakura-300 decoration-wavy decoration-2 underline-offset-4 after:absolute after:inset-0 after:rounded-lg group-hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-4 focus-visible:after:outline-focus"
          >
            {product.name}
          </Link>
        </h3>
        <Rating value={product.rating} count={product.reviewCount} />
        <Price
          amount={product.price}
          compareAt={product.compareAtPrice}
          from={product.priceMax > product.price}
          className="mt-0.5"
        />
      </div>
    </article>
  );
}
