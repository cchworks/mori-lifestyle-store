import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layout/section";
import { ProductDetailSkeleton, ProductDetailView } from "@/features/catalog/components/product-detail-view";
import { ProductJsonLd } from "@/features/catalog/components/product-json-ld";
import { RelatedProducts } from "@/features/catalog/components/related-products";
import { getProductBySlug, listProductSlugs } from "@/features/catalog/queries";

export async function generateStaticParams() {
  return (await listProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return {};
  const cover = product.images?.[0];
  return {
    title: product.name,
    description: product.blurb ?? product.description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.blurb ?? product.description,
      type: "website",
      url: `/products/${product.slug}`,
      ...(cover ? { images: [{ url: cover.url, alt: cover.alt, ...(cover.width && cover.height ? { width: cover.width, height: cover.height } : {}) }] } : {}),
    },
  };
}

/**
 * `params` is awaited inside <Suspense>: products created in the admin after the
 * build are not in generateStaticParams, so they get the App Shell (skeleton)
 * first and their page is stored in the ISR cache on the first visit.
 */
export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Container className="flex flex-col gap-14 py-8 md:py-12">
      <Suspense fallback={<ProductDetailSkeleton />}>{params.then(({ slug }) => <ProductContent slug={slug} />)}</Suspense>
    </Container>
  );
}

async function ProductContent({ slug }: { slug: string }) {
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return (
    <>
      <ProductJsonLd product={product} />
      <ProductDetailView product={product} />
      <RelatedProducts productId={product.id} />
    </>
  );
}
