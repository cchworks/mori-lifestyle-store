import { SectionHeading } from "@/components/layout/section";
import { t } from "@/lib/i18n";
import { getRelatedProducts } from "../queries";
import { ProductGrid } from "./product-grid";

export async function RelatedProducts({ productId }: { productId: string }) {
  const products = await getRelatedProducts(productId);
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="related-title" className="flex flex-col gap-8 border-t-2 border-dashed border-line pt-12">
      <SectionHeading
        id="related-title"
        eyebrow={{ jp: t.pdp.relatedEyebrowJp, label: t.pdp.relatedEyebrow, tone: "matcha" }}
        title={t.pdp.related}
      />
      <ProductGrid products={products} />
    </section>
  );
}
