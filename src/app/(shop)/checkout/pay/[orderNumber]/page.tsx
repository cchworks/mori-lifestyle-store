import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { OrderDetailSkeleton } from "@/features/orders/components/order-detail-view";
import { PaymentView } from "@/features/orders/components/payment-view";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.payment.metaTitle, robots: { index: false } };

/** Params are runtime data (no generateStaticParams), so they are read inside Suspense. */
export default function PaymentPage({ params }: PageProps<"/checkout/pay/[orderNumber]">) {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: t.payment.eyebrowJp, label: t.payment.eyebrow, tone: "matcha" }} title={t.payment.title} />
      <Suspense fallback={<OrderDetailSkeleton />}>
        {params.then(({ orderNumber }) => (
          <PaymentView orderNumber={orderNumber} />
        ))}
      </Suspense>
    </Container>
  );
}
