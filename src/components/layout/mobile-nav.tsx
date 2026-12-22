"use client";

import { Heart, User } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/components/illustrations/category-icons";
import { Moko } from "@/components/illustrations/moko";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import type { CategoryRow } from "@/features/catalog/types";
import { t } from "@/lib/i18n";
import { mainNav } from "@/lib/site";
import { Logo } from "./logo";

export type NavCategory = Pick<CategoryRow, "slug" | "name" | "icon">;

interface MobileNavProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: readonly NavCategory[];
}

export function MobileNav({ open, onOpenChange, categories }: MobileNavProps) {
  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" title={<Logo compact />} srDescription={t.nav.menuDescription}>
        <nav aria-label={t.nav.mobileNavLabel} className="flex flex-col gap-6 px-5 py-6">
          <ul className="flex flex-col">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={close}
                  className="flex items-center justify-between rounded-md px-3 py-3 font-display text-h3 font-extrabold text-fg-strong hover:bg-sakura-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <section aria-labelledby="mobile-cats" className="flex flex-col gap-3">
            <h2 id="mobile-cats" className="px-3 text-caption font-extrabold tracking-[0.08em] text-fg-muted uppercase">
              {t.nav.categories}
            </h2>
            <ul className="grid grid-cols-2 gap-2">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/categories/${c.slug}`}
                    onClick={close}
                    className="flex items-center gap-2 rounded-md bg-surface p-2 font-display text-body-sm font-bold text-fg-strong shadow-soft hover:bg-sakura-50"
                  >
                    <CategoryIcon name={c.icon} className="size-9 shrink-0" />
                    <span className="leading-tight">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <ul className="flex flex-col gap-1 border-t-2 border-dashed border-line pt-4">
            <li>
              <Link href="/account" onClick={close} className="flex items-center gap-3 rounded-md px-3 py-2.5 font-bold hover:bg-sakura-100">
                <User className="size-5" strokeWidth={2.2} aria-hidden /> {t.nav.signIn}
              </Link>
            </li>
            <li>
              <Link href="/account/wishlist" onClick={close} className="flex items-center gap-3 rounded-md px-3 py-2.5 font-bold hover:bg-sakura-100">
                <Heart className="size-5" strokeWidth={2.2} aria-hidden /> {t.nav.favorites}
              </Link>
            </li>
          </ul>

          <div className="flex items-center gap-3 rounded-lg bg-matcha-100 p-4">
            <Moko mood="wave" className="w-14 shrink-0" />
            <p className="text-body-sm font-semibold text-matcha-900">{t.announcement.messages[0].text}</p>
          </div>
        </nav>
      </SheetContent>
    </Dialog>
  );
}
