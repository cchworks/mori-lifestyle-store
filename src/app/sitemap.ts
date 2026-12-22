import type { MetadataRoute } from "next";
import { listCategories, listProductSlugs } from "@/features/catalog/queries";
import { getPublicEnv } from "@/lib/env";

/** Storefront pages worth indexing: home, listings, info pages, every active category and product. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getPublicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const [categories, productSlugs] = await Promise.all([listCategories(), listProductSlugs()]);
  const fixed = ["/", "/products", "/about", "/shipping", "/faq", "/privacy"];
  return [
    ...fixed.map((path) => ({ url: `${site}${path === "/" ? "" : path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.6 })),
    ...categories.map((c) => ({ url: `${site}/categories/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...productSlugs.map((slug) => ({ url: `${site}/products/${slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
