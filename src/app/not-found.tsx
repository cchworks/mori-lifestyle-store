import type { Metadata } from "next";
import { ShopChrome } from "@/components/layout/shop-chrome";
import { NotFoundContent } from "@/features/errors/not-found-content";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.notFound.metaTitle };

export default function RootNotFound() {
  return (
    <ShopChrome>
      <NotFoundContent />
    </ShopChrome>
  );
}
