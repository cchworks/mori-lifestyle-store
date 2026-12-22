import { getPublicEnv } from "@/lib/env";
import { CURRENCY } from "@/lib/i18n";
import type { ProductDetail } from "../types";

/**
 * schema.org Product for rich results. `<` is escaped to prevent script injection.
 * URLs are absolute, built from `NEXT_PUBLIC_SITE_URL` (set it to the real domain in production).
 */
export function ProductJsonLd({ product }: { product: ProductDetail }) {
  const url = `${getPublicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/products/${product.slug}`;
  const images = (product.images ?? []).map((i) => i.url);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url,
    ...(images.length > 0 ? { image: images } : {}),
    description: product.description ?? product.blurb,
    sku: product.variants[0]?.sku,
    category: product.category.name,
    brand: { "@type": "Brand", name: "MORI" },
    ...(product.reviewCount > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount } }
      : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: CURRENCY,
      lowPrice: product.price,
      highPrice: product.priceMax,
      offerCount: product.variantCount,
      url,
      availability: product.totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
