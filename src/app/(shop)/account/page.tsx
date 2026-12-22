import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { AccountOverview, AccountOverviewSkeleton } from "@/features/account/components/account-overview";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.account.metaTitle, robots: { index: false } };

/** Static shell; the member's data streams in behind Suspense (cookies are read per request). */
export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: t.account.eyebrowJp, label: t.account.eyebrow, tone: "matcha" }} title={t.account.metaTitle} description={t.account.body} />
      <Suspense fallback={<AccountOverviewSkeleton />}>
        <AccountContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function AccountContent({ searchParams }: Pick<PageProps<"/account">, "searchParams">) {
  const params = await searchParams;
  const notice = params.welcome === "1" ? "welcome" : params.updated === "password" ? "password" : null;
  return <AccountOverview notice={notice} />;
}
