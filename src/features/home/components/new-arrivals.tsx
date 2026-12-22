import { Container, Highlight, SectionHeading } from "@/components/layout/section";
import { ProductCard } from "@/features/catalog/components/product-card";
import type { ProductSummary } from "@/features/catalog/types";
import { t } from "@/lib/i18n";
import { Carousel } from "./carousel";

export function NewArrivals({ products }: { products: ProductSummary[] }) {
  return (
    <section aria-labelledby="new-title" className="relative py-12 md:py-16">
      <div aria-hidden className="absolute inset-x-0 top-24 bottom-0 -z-10 rounded-t-[3rem] bg-fuji-50 md:rounded-t-[5rem]" />
      <Container className="flex flex-col gap-8">
        <SectionHeading
          id="new-title"
          eyebrow={{ jp: t.home.newArrivals.eyebrowJp, label: t.home.newArrivals.eyebrow, tone: "fuji" }}
          title={
            <>
              {t.home.newArrivals.titleBefore}
              <Highlight className="stroke-fuji-400">{t.home.newArrivals.titleHighlight}</Highlight>
            </>
          }
          description={t.home.newArrivals.description}
          action={{ label: t.home.newArrivals.action, href: "/products?sort=newest" }}
        />
        <Carousel label={t.home.newArrivals.carouselLabel} previousLabel={t.home.newArrivals.previous} nextLabel={t.home.newArrivals.next}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
