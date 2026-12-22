"use client";

import { Check, ShoppingBag } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";
import type { ProductSummary } from "@/features/catalog/types";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useAddToCart } from "../hooks";

/**
 * Round "quick add" button on product cards (single-variant products only;
 * multi-variant cards link to the product page instead). The server checks
 * stock before the cart changes; feedback is the icon morph, badge bounce and
 * toast — it never navigates or opens the drawer, so browsing is not interrupted.
 */
export function QuickAddButton({ product, className }: { product: ProductSummary; className?: string }) {
  const add = useAddToCart();
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1400);
    return () => clearTimeout(t);
  }, [added]);

  const soldOut = product.totalStock <= 0;

  return (
    <button
      type="button"
      disabled={soldOut}
      aria-busy={add.isPending}
      onClick={() =>
        // Ignore double clicks while the server is still checking stock.
        !add.isPending &&
        add.mutate(
          { variantId: product.defaultVariantId, quantity: 1, name: product.name },
          { onSuccess: () => setAdded(true) },
        )
      }
      aria-label={soldOut ? t.product.outOfStockLabel(product.name) : t.product.addToCartLabel(product.name)}
      className={cn(
        "grid size-11 place-items-center rounded-full border-2 border-ink-800 text-fg-strong shadow-sticker",
        "transition-[translate,box-shadow,background-color] duration-150",
        "hover:-translate-y-px hover:shadow-[0_4px_0_var(--color-ink-800)] active:translate-y-[2px] active:shadow-[0_1px_0_var(--color-ink-800)]",
        "disabled:border-ink-300 disabled:text-ink-400 disabled:shadow-none",
        added ? "bg-matcha-300" : "bg-surface hover:bg-yuzu-200",
        className,
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={added ? "check" : "bag"}
          initial={{ scale: 0.3, rotate: -45, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0.3, opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
          className="grid place-items-center"
        >
          {added ? <Check className="size-5" strokeWidth={3} /> : <ShoppingBag className="size-5" strokeWidth={2.2} />}
        </m.span>
      </AnimatePresence>
    </button>
  );
}
