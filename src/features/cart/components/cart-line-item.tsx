"use client";

import { AlertCircle, PackageX, Trash2 } from "lucide-react";
import Link from "next/link";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { ProductMedia } from "@/features/catalog/components/product-media";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useRemoveCartItem, useUpdateCartQuantity } from "../hooks";
import type { QuotedCartLine } from "../types";

interface CartLineItemProps {
  line: QuotedCartLine;
  /** Quantity from the store — moves instantly while the quote catches up */
  quantity: number;
  /** True while a newer quote is loading: totals are shown faded */
  stale?: boolean;
  /** Called when a product link is followed (closes the drawer) */
  onNavigate?: () => void;
  size?: "sm" | "md";
}

export function CartLineItem({ line, quantity, stale, onNavigate, size = "sm" }: CartLineItemProps) {
  const update = useUpdateCartQuantity();
  const remove = useRemoveCartItem();
  const product = line.product;
  const name = product?.name ?? t.cart.unavailableName;
  const purchasable = line.status === "ok" || line.status === "adjusted";
  const href = product ? `/products/${product.slug}` : undefined;

  return (
    <div className={cn("flex gap-4 py-4", !purchasable && "opacity-90")}>
      <div className={cn("shrink-0", size === "md" ? "w-24 sm:w-28" : "w-20")}>
        {product && href ? (
          <Link href={href} onClick={onNavigate} tabIndex={-1} aria-hidden>
            <ProductMedia product={product} radius="md" dimmed={!purchasable} />
          </Link>
        ) : (
          <div className="grid aspect-4/5 place-items-center rounded-md bg-surface-sunken text-fg-subtle">
            <PackageX className="size-7" aria-hidden />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {href ? (
              <Link href={href} onClick={onNavigate} className="font-display font-bold leading-snug text-fg-strong hover:text-primary">
                {name}
              </Link>
            ) : (
              <p className="font-display font-bold leading-snug text-fg-muted">{name}</p>
            )}
            {product?.variantName && <p className="mt-0.5 text-body-sm text-fg-muted">{product.variantName}</p>}
            {purchasable && (
              <p className="mt-0.5 text-caption text-fg-subtle tabular-nums">{t.cart.unitPrice(formatPrice(line.unitPrice))}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => remove({ variantId: line.variantId, name })}
            aria-label={t.cart.remove(name)}
            className="-mt-1 -mr-1 grid size-9 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 className="size-4" strokeWidth={2.2} aria-hidden />
          </button>
        </div>

        {line.status !== "ok" && <LineNotice line={line} />}

        {purchasable && (
          <div className="mt-auto flex items-center justify-between gap-2">
            <QuantityStepper
              size="sm"
              value={Math.min(quantity, Math.max(1, line.maxQuantity))}
              max={Math.max(1, line.maxQuantity)}
              itemName={name}
              onChange={(q) => update.mutate({ variantId: line.variantId, quantity: q })}
            />
            <span
              className={cn(
                "font-display font-extrabold tabular-nums transition-opacity",
                stale && "opacity-50",
              )}
            >
              {formatPrice(line.lineTotal)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function LineNotice({ line }: { line: QuotedCartLine }) {
  const text =
    line.status === "adjusted"
      ? t.cart.lineStatus.adjusted(line.maxQuantity)
      : line.status === "out_of_stock"
        ? t.cart.lineStatus.outOfStock
        : t.cart.lineStatus.unavailable;
  const danger = line.status !== "adjusted";

  return (
    <p
      className={cn(
        "flex items-start gap-1.5 rounded-md px-2.5 py-1.5 text-caption font-bold",
        danger ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning",
      )}
    >
      <AlertCircle className="mt-px size-3.5 shrink-0" strokeWidth={2.6} aria-hidden />
      {text}
    </p>
  );
}
