"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";

/** Error boundary for admin pages: the back-office chrome stays, the page offers a retry. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      mood="confused"
      title={t.admin.errors.loadTitle}
      description={t.admin.errors.loadBody}
      action={<Button onClick={() => retry()}>{t.cart.retry}</Button>}
    />
  );
}
