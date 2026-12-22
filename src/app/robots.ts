import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/lib/env";

/** Private and per-user areas stay out of crawlers' way (they are noindex as well). */
export default function robots(): MetadataRoute.Robots {
  const site = getPublicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/checkout", "/cart", "/api/", "/auth/", "/search", "/styleguide"],
    },
    sitemap: `${site}/sitemap.xml`,
  };
}
