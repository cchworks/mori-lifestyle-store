import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { OrderDetailSkeleton, OrderDetailView } from "@/features/orders/components/order-detail-view";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.orders.metaTitle, robots: { index: false } };

/** Params and the session are runtime data, read inside Suspense. */
export default function OrderPage({ params, searchParams }: PageProps<"/account/orders/[orderNumber]">) {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: t.orders.eyebrowJp, label: t.orders.eyebrow, tone: "sora" }} title={t.orders.metaTitle} />
      <Suspense fallback={<OrderDetailSkeleton />}>
        {Promise.all([params, searchParams]).then(([{ orderNumber }, query]) => (
          <OrderDetailView orderNumber={orderNumber} paid={query.paid === "1"} />
        ))}
      </Suspense>
    </Container>
  );
}
