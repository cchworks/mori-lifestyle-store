"use client";

import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Form from "next/form";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { selectCount, useCartStore } from "@/features/cart/store";
import { useWishlist, useWishlistPendingSync } from "@/features/wishlist/hooks";
import { t } from "@/lib/i18n";
import { mainNav } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { MobileNav, type NavCategory } from "./mobile-nav";

const iconBtn =
  "relative grid size-11 place-items-center rounded-full text-fg-strong transition-colors hover:bg-sakura-100 [&>svg]:size-[22px]";

/** `adminSlot`: server-rendered admin link (null for everyone else), streamed in its own Suspense. */
export function Header({ categories, adminSlot }: { categories: readonly NavCategory[]; adminSlot?: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useWishlistPendingSync();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,box-shadow] duration-300",
        scrolled ? "bg-canvas/85 shadow-[0_1px_0_var(--color-line),0_8px_24px_rgb(61_52_48/0.06)] backdrop-blur-md" : "bg-canvas",
      )}
    >
      <div
        className={cn(
          "mx-auto grid max-w-[1240px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 transition-[height] duration-300 sm:px-5 lg:grid-cols-[auto_1fr_auto] lg:gap-8",
          scrolled ? "h-16" : "h-[4.5rem] lg:h-20",
        )}
      >
        {/* Left: menu (mobile) + logo (desktop) */}
        <div className="flex items-center gap-1">
          <button type="button" className={cn(iconBtn, "lg:hidden")} onClick={() => setMenuOpen(true)} aria-label={t.nav.openMenu}>
            <Menu strokeWidth={2.2} />
          </button>
          <button
            type="button"
            className={cn(iconBtn, "md:hidden")}
            onClick={() => setSearchOpen((o) => !o)}
            aria-label={searchOpen ? t.search.close : t.search.open}
            aria-expanded={searchOpen}
            aria-controls="mobile-search"
          >
            {searchOpen ? <X strokeWidth={2.2} /> : <Search strokeWidth={2.2} />}
          </button>
          <Logo className="hidden lg:inline-flex" />
        </div>

        {/* Center: logo (mobile) / nav (desktop) */}
        <Logo compact className="lg:hidden" />
        <nav aria-label={t.nav.mainNavLabel} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="relative rounded-full px-4 py-2 font-display text-body font-bold text-fg-strong transition-colors hover:bg-sakura-100 hover:text-sakura-800"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Right: search + actions */}
        <div className="flex items-center justify-end gap-0.5 sm:gap-1">
          <SearchForm className="mr-2 hidden w-56 md:flex xl:w-64" />
          {adminSlot}
          <Link href="/account/wishlist" className={cn(iconBtn, "hidden sm:grid")} aria-label={t.nav.favorites}>
            <Heart strokeWidth={2.2} />
            <WishlistDot />
          </Link>
          <Link href="/account" className={cn(iconBtn, "hidden sm:grid")} aria-label={t.nav.account}>
            <User strokeWidth={2.2} />
          </Link>
          <CartButton />
        </div>
      </div>

      <AnimatePresence initial={false}>
        {searchOpen && (
          <m.div
            id="mobile-search"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden md:hidden"
          >
            <div className="px-4 pb-4">
              <SearchForm autoFocus onEscape={() => setSearchOpen(false)} />
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <MobileNav open={menuOpen} onOpenChange={setMenuOpen} categories={categories} />
    </header>
  );
}

function SearchForm({ className, autoFocus, onEscape }: { className?: string; autoFocus?: boolean; onEscape?: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <Form action="/search" role="search" className={cn("relative flex items-center", className)}>
      <label htmlFor={autoFocus ? "q-mobile" : "q"} className="sr-only">
        {t.search.label}
      </label>
      <input
        ref={ref}
        id={autoFocus ? "q-mobile" : "q"}
        name="q"
        type="search"
        autoFocus={autoFocus}
        placeholder={t.search.placeholder}
        onKeyDown={(e) => e.key === "Escape" && onEscape?.()}
        className="h-11 w-full rounded-full border-2 border-transparent bg-surface-sunken pr-4 pl-11 text-body-sm text-fg transition-[border-color,background-color] placeholder:text-fg-subtle hover:border-line-strong focus-visible:border-primary focus-visible:bg-surface focus-visible:outline-none"
      />
      <Search aria-hidden className="pointer-events-none absolute left-4 size-[18px] text-fg-muted" strokeWidth={2.4} />
    </Form>
  );
}

function WishlistDot() {
  const count = useWishlist().ids.length;
  if (!count) return null;
  return (
    <>
      <span aria-hidden className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-canvas bg-sakura-500" />
      <span className="sr-only">{t.favorites.savedCount(count)}</span>
    </>
  );
}

function CartButton() {
  const count = useCartStore(selectCount);
  const pulse = useCartStore((s) => s.addedPulse);
  const setOpen = useCartStore((s) => s.setOpen);

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={t.cart.openLabel(count)}
      className={cn(iconBtn, "ml-0.5")}
    >
      <m.span key={pulse} className="grid place-items-center" animate={pulse ? { rotate: [0, -14, 10, -4, 0] } : undefined} transition={{ duration: 0.5 }}>
        <ShoppingBag strokeWidth={2.2} className="size-[22px]" />
      </m.span>
      <AnimatePresence>
        {count > 0 && (
          <m.span
            key={pulse}
            aria-hidden
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 600, damping: 15 }}
            className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-canvas bg-primary px-1 font-display text-[0.6875rem] font-extrabold text-on-primary tabular-nums"
          >
            {count > 99 ? "99+" : count}
          </m.span>
        )}
      </AnimatePresence>
    </button>
  );
}
