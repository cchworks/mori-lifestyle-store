import Link from "next/link";
import { Sparkle } from "@/components/illustrations/decorations";
import { Container, Highlight, SectionHeading } from "@/components/layout/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { ProductCard, productHref } from "@/features/catalog/components/product-card";
import { ProductMedia } from "@/features/catalog/components/product-media";
import type { ProductSummary } from "@/features/catalog/types";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { t } from "@/lib/i18n";

interface FeaturedProductsProps {
  spotlight: ProductSummary;
  picks: ProductSummary[];
}

/**
 * Editorial layout (one spotlight + 2×2 grid) instead of a uniform row,
 * so the section reads like a curated shelf rather than a template grid.
 */
export function FeaturedProducts({ spotlight, picks }: FeaturedProductsProps) {
  return (
    <section aria-labelledby="featured-title" className="py-12 md:py-16">
      <Container className="flex flex-col gap-8">
        <SectionHeading
          id="featured-title"
          eyebrow={{ jp: t.home.featured.eyebrowJp, label: t.home.featured.eyebrow, tone: "sakura" }}
          title={
            <>
              {t.home.featured.titleBefore}
              <Highlight>{t.home.featured.titleHighlight}</Highlight>
            </>
          }
          description={t.home.featured.description}
          action={{ label: t.home.featured.action, href: "/products?sort=popular" }}
        />

        <div className="grid gap-x-4 gap-y-10 lg:grid-cols-[1.1fr_2fr] lg:gap-8">
          <Spotlight product={spotlight} />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5 lg:grid-cols-2 lg:gap-x-6">
            {picks.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}

function Spotlight({ product }: { product: ProductSummary }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-sakura-100 p-3 sm:p-4 md:grid md:grid-cols-2 md:gap-6 lg:flex lg:gap-0">
      <ProductMedia product={product} radius="xl" className="bg-sakura-200">
        <Badge tone="sakura" sticker className="absolute top-4 left-4 -rotate-3 bg-surface">
          <Sparkle className="size-3.5" /> {t.home.featured.spotlightBadge}
        </Badge>
        <WishlistButton productId={product.id} productName={product.name} className="absolute top-3.5 right-3.5 z-10" />
      </ProductMedia>

      <div className="flex flex-col gap-3 px-2 pt-5 pb-2 md:justify-center md:px-0 lg:px-2">
        <Rating value={product.rating} count={product.reviewCount} size="md" />
        <h3 className="text-h2 font-extrabold">
          <Link href={productHref(product)} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus">
            {product.name}
          </Link>
        </h3>
        {product.blurb && <p className="text-body text-fg-muted">{product.blurb}</p>}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <Price amount={product.price} compareAt={product.compareAtPrice} size="lg" />
          <Button asChild variant="primary" className="relative z-10">
            <Link href={productHref(product)} tabIndex={-1} aria-hidden>
              {t.home.featured.spotlightCta}
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
