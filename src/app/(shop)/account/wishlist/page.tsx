import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container, SectionHeading } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { listAllProducts } from "@/features/catalog/queries";
import { listMyWishlistIds } from "@/features/wishlist/queries";
import { requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";

const c = t.favorites.page;

export const metadata: Metadata = { title: c.metaTitle, robots: { index: false } };

/** FR-WISH-02. Static heading; the member's list streams in (session + RLS read). */
export default function WishlistPage() {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={{ jp: c.eyebrowJp, label: c.eyebrow, tone: "sakura" }} title={c.title} description={c.body} />
      <Suspense fallback={<ProductGridSkeleton count={4} />}>
        <WishlistContent />
      </Suspense>
    </Container>
  );
}

async function WishlistContent() {
  const user = await requireUser("/account/wishlist");
  const [ids, products] = await Promise.all([listMyWishlistIds(user.id), listAllProducts()]);
  // Same cards as the shop (price, stock, quick add); products no longer on sale drop out.
  const byId = new Map(products.map((p) => [p.id, p]));
  const saved = ids.flatMap((id) => byId.get(id) ?? []);
  const hidden = ids.length - saved.length;

  if (saved.length === 0) {
    return (
      <EmptyState
        mood="sleepy"
        title={c.emptyTitle}
        description={hidden > 0 ? c.unavailable(hidden) : c.emptyBody}
        action={
          <Button asChild>
            <Link href="/products">{c.browse}</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-body-sm font-bold text-fg-muted" aria-live="polite">
        {c.count(saved.length)}
        {hidden > 0 && <span className="ml-2 font-normal">{c.unavailable(hidden)}</span>}
      </p>
      <ProductGrid products={saved} label={c.title} />
    </div>
  );
}
