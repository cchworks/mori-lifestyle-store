import { t } from "@/lib/i18n";

export const site = {
  name: t.brand.name,
  fullName: t.brand.fullName,
  tagline: t.brand.tagline,
  taglineZh: t.brand.taglineZh,
  description: t.brand.description,
} as const;

export const mainNav = [
  { label: t.nav.shop, href: "/products" },
  { label: t.nav.newArrivals, href: "/products?sort=newest" },
  { label: t.nav.bestSellers, href: "/products?sort=popular" },
  { label: t.nav.ourStory, href: "/about" },
] as const;
