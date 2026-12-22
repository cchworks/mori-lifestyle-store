import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { SearchResults, SearchResultsSkeleton } from "@/features/catalog/components/search-results";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.searchPage.metaTitle,
  // Result pages are infinite and thin — keep them out of the index.
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: t.searchPage.eyebrowJp, label: t.search.label, tone: "sora" }} title={t.searchPage.title} />
      <Suspense fallback={<SearchResultsSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
