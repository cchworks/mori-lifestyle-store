import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { OrderList, OrderListSkeleton } from "@/features/orders/components/order-list";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.orders.metaTitle, robots: { index: false } };

export default function OrdersPage() {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: t.orders.eyebrowJp, label: t.orders.eyebrow, tone: "sora" }} title={t.orders.metaTitle} description={t.orders.body} />
      <Suspense fallback={<OrderListSkeleton />}>
        <OrderList />
      </Suspense>
    </Container>
  );
}
