import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { CheckoutSkeleton, CheckoutView } from "@/features/checkout/components/checkout-view";
import { getCheckoutContact, listMyAddresses } from "@/features/checkout/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.checkout.metaTitle, robots: { index: false } };

/** Static shell; member data (addresses, contact) streams in behind Suspense. Proxy requires login. */
export default function CheckoutPage() {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: t.checkout.eyebrowJp, label: t.checkout.eyebrow, tone: "sakura" }} title={t.checkout.title} description={t.checkout.body} />
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutData />
      </Suspense>
    </Container>
  );
}

async function CheckoutData() {
  const [addresses, contact] = await Promise.all([listMyAddresses(), getCheckoutContact()]);
  return <CheckoutView addresses={addresses} contact={contact} />;
}
