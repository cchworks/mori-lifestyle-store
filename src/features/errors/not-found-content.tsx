import Link from "next/link";
import { Container } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";

export function NotFoundContent() {
  return (
    <Container className="py-16">
      <EmptyState
        mood="lost"
        title={t.notFound.title}
        description={t.notFound.body}
        action={
          <>
            <Button asChild>
              <Link href="/">{t.notFound.backHome}</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/products">{t.notFound.browseProducts}</Link>
            </Button>
          </>
        }
      />
    </Container>
  );
}
