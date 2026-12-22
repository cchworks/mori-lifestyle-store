"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useCartQuote } from "../hooks";
import type { CartQuote } from "../types";
import { CartLineItem } from "./cart-line-item";

interface CartContentsProps {
  /** Drawer: compact rows; page: larger media */
  size?: "sm" | "md";
  onNavigate?: () => void;
  /** Rendered below / beside the lines once a quote exists (e.g. <CartSummary />) */
  renderSummary: (quote: CartQuote, stale: boolean) => React.ReactNode;
  className?: string;
  listClassName?: string;
}

/**
 * Every cart state in one place: not yet hydrated / loading → skeleton,
 * empty → Moko, error → retry, otherwise lines + summary.
 */
export function CartContents({ size = "sm", onNavigate, renderSummary, className, listClassName }: CartContentsProps) {
  const { data, items, hydrated, isEmpty, isPending, isError, isFetching, isPlaceholderData, refetch } = useCartQuote();

  if (isEmpty) {
    return (
      <EmptyState
        mood="sleepy"
        size="sm"
        title={t.cart.emptyTitle}
        description={t.cart.emptyBody}
        action={
          <Button asChild variant="secondary" onClick={onNavigate}>
            <Link href="/products">{t.cart.startShopping}</Link>
          </Button>
        }
      />
    );
  }

  if (isError && !data) {
    return (
      <EmptyState
        mood="confused"
        size="sm"
        title={t.cart.errorTitle}
        description={t.cart.errorBody}
        action={
          <Button variant="secondary" onClick={() => void refetch()}>
            {t.cart.retry}
          </Button>
        }
      />
    );
  }

  if (!hydrated || isPending || !data) return <CartSkeleton rows={Math.max(1, Math.min(items.length, 3))} />;

  const quantities = new Map(items.map((i) => [i.variantId, i.quantity]));
  // Lines removed locally disappear at once, before the next quote arrives.
  const lines = data.lines.filter((l) => quantities.has(l.variantId));
  const stale = isPlaceholderData || isFetching;

  return (
    <div className={className}>
      <ul className={cn("flex flex-col divide-y-2 divide-dashed divide-line", listClassName)}>
        {lines.map((line) => (
          <li key={line.variantId}>
            <CartLineItem
              line={line}
              quantity={quantities.get(line.variantId) ?? line.quantity}
              stale={stale}
              onNavigate={onNavigate}
              size={size}
            />
          </li>
        ))}
      </ul>
      {renderSummary(data, stale)}
    </div>
  );
}

export function CartSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div role="status" className="flex flex-col gap-5 py-4">
      <span className="sr-only">{t.cart.loading}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="aspect-4/5 w-20 rounded-md" />
          <div className="flex flex-1 flex-col gap-2 pt-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="mt-auto h-9 w-28 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
