import type { Metadata } from "next";
import { Container, SectionHeading } from "@/components/layout/section";
import { CartPageView } from "@/features/cart/components/cart-page-view";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.cart.page.metaTitle,
  robots: { index: false },
};

/** Static shell; the guest cart lives in the browser and is priced by /api/cart/quote. */
export default function CartPage() {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: t.cart.page.eyebrowJp, label: t.cart.page.eyebrow, tone: "sakura" }} title={t.cart.page.title} />
      <CartPageView />
    </Container>
  );
}
