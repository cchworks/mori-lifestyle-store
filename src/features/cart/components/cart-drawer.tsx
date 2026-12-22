"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { useToastStore } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { useCartQuote, useCartQuoteSync } from "../hooks";
import { selectCount, useCartStore } from "../store";
import { CartContents } from "./cart-contents";
import { CartSummary } from "./cart-summary";

/** Always mounted (ShopChrome): also keeps the stored cart in sync with server stock. */
export function CartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const setOpen = useCartStore((s) => s.setOpen);
  const count = useCartStore(selectCount);
  useCartQuoteSync();

  // Pending toasts would cover the drawer footer (Checkout); the drawer itself is the feedback now.
  useEffect(() => {
    if (isOpen) useToastStore.setState({ toasts: [] });
  }, [isOpen]);

  const close = () => setOpen(false);

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        title={
          <>
            <ShoppingBag className="size-5" strokeWidth={2.4} aria-hidden />
            {t.cart.title}
            {count > 0 && (
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-caption font-extrabold text-sakura-800">
                {t.cart.itemCount(count)}
              </span>
            )}
          </>
        }
        srDescription={t.cart.description}
        footer={<DrawerFooter onNavigate={close} />}
      >
        <CartContents onNavigate={close} listClassName="px-5" renderSummary={() => null} className="pb-2" />
      </SheetContent>
    </Dialog>
  );
}

/** Sticky footer: totals + checkout stay visible while the lines scroll. */
function DrawerFooter({ onNavigate }: { onNavigate: () => void }) {
  const { data, isEmpty, isPlaceholderData, isFetching } = useCartQuote();
  if (isEmpty || !data) return null;

  return (
    <div className="flex flex-col gap-3">
      <CartSummary quote={data} stale={isPlaceholderData || isFetching} onCheckout={onNavigate} />
      <Link
        href="/cart"
        onClick={onNavigate}
        className="self-center rounded-full px-3 py-1 text-body-sm font-bold text-primary underline-offset-4 hover:underline"
      >
        {t.cart.viewCartPage}
      </Link>
    </div>
  );
}
