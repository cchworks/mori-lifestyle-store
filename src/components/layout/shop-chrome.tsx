import { Suspense } from "react";
import { AdminShortcut } from "@/components/layout/admin-shortcut";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { CartDrawer } from "@/features/cart/components/cart-drawer";
import { listCategories } from "@/features/catalog/queries";
import { WishlistSession } from "@/features/wishlist/components/wishlist-session";
import { t } from "@/lib/i18n";

/** Storefront frame shared by the (shop) layout and the root 404 page. */
export async function ShopChrome({ children }: { children: React.ReactNode }) {
  // Only what the nav needs crosses into the client bundle.
  const categories = (await listCategories()).map(({ slug, name, icon }) => ({ slug, name, icon }));

  return (
    <>
      <a
        href="#main"
        className="sr-only z-70 rounded-full bg-primary px-5 py-3 font-display font-bold text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.nav.skipToContent}
      </a>
      <AnnouncementBar />
      <Header
        categories={categories}
        adminSlot={
          <Suspense fallback={null}>
            <AdminShortcut />
          </Suspense>
        }
      />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer categories={categories} />
      <CartDrawer />
      <Suspense fallback={null}>
        <WishlistSession />
      </Suspense>
    </>
  );
}
