"use client";

import { useEffect } from "react";
import { Container } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";

/** Error boundary for storefront pages: header and footer stay, the page body offers a retry. */
export default function ShopError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Replaced by an error-reporting service later (Roadmap B7).
    console.error(error);
  }, [error]);

  return (
    <Container className="py-12">
      <EmptyState
        mood="confused"
        title={t.catalog.errorTitle}
        description={t.catalog.errorBody}
        action={<Button onClick={() => retry()}>{t.catalog.retry}</Button>}
      />
    </Container>
  );
}
