"use client";

import { ShoppingBag } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { MAX_QTY_PER_ITEM, selectQuantityOf, useAddToCart, useCartStore } from "@/features/cart";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { LOW_STOCK_THRESHOLD, type ProductDetail, type ProductVariant } from "../types";
import { VariantSelector } from "./variant-selector";

/** Default variant if it is in stock, otherwise the first one that is. */
function initialVariant(variants: readonly ProductVariant[], defaultId: string): ProductVariant | undefined {
  const byDefault = variants.find((v) => v.id === defaultId);
  if (byDefault && byDefault.stock > 0) return byDefault;
  return variants.find((v) => v.stock > 0) ?? byDefault ?? variants[0];
}

/**
 * Price, stock, variant and quantity for the product page — the only client
 * island on it. Prices and stock shown here are for display (cached); the
 * server re-checks stock when adding and re-prices the cart.
 */
export function PurchasePanel({ product }: { product: ProductDetail }) {
  const add = useAddToCart();
  const groupName = useId();

  const [variantId, setVariantId] = useState(() => initialVariant(product.variants, product.defaultVariantId)?.id ?? "");
  const [quantity, setQuantity] = useState(1);

  const variant = product.variants.find((v) => v.id === variantId);
  const stock = variant?.stock ?? 0;
  const soldOut = stock <= 0;
  // What is already in the cart counts towards the per-item limit.
  const inCart = useCartStore(selectQuantityOf(variantId));
  const remaining = Math.max(0, Math.min(MAX_QTY_PER_ITEM, stock) - inCart);
  const limitReached = !soldOut && remaining === 0;
  const maxQty = Math.max(1, remaining);

  const selectVariant = (id: string) => {
    setVariantId(id);
    setQuantity(1);
  };

  const addToCart = () => {
    if (!variant || soldOut || limitReached || add.isPending) return;
    add.mutate(
      {
        variantId: variant.id,
        quantity: Math.min(quantity, remaining),
        name: product.variantCount > 1 ? `${product.name}・${variant.name}` : product.name,
      },
      { onSuccess: () => setQuantity(1) },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Price amount={variant?.price ?? product.price} compareAt={variant?.compareAtPrice} size="lg" />
        <p
          className={cn(
            "flex items-center gap-2 text-body-sm font-bold",
            soldOut ? "text-fg-muted" : stock <= LOW_STOCK_THRESHOLD ? "text-sakura-800" : "text-success",
          )}
        >
          <span className="sr-only">{t.pdp.stockStatus}：</span>
          <span aria-hidden className={cn("size-2 rounded-full", soldOut ? "bg-ink-400" : stock <= LOW_STOCK_THRESHOLD ? "bg-sakura-600" : "bg-matcha-500")} />
          {soldOut ? t.product.outOfStock : stock <= LOW_STOCK_THRESHOLD ? t.product.lowStock(stock) : t.product.inStock}
        </p>
      </div>

      {product.variantCount > 1 && (
        <VariantSelector
          name={groupName}
          legend={product.optionName ?? t.pdp.defaultOptionName}
          variants={product.variants}
          value={variantId}
          onChange={selectVariant}
        />
      )}

      {soldOut ? (
        <p className="rounded-lg bg-surface-muted px-4 py-3 text-body-sm text-fg-muted">{t.pdp.soldOutNotice}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <span className="font-display text-body-sm font-extrabold text-fg-strong">{t.quantity.label}</span>
          <QuantityStepper
            value={Math.min(quantity, maxQty)}
            onChange={setQuantity}
            max={maxQty}
            itemName={product.name}
            className="self-start"
          />
          {inCart > 0 && (
            <p className="text-caption text-fg-muted">
              {limitReached ? t.cart.errors.limitReached(Math.min(MAX_QTY_PER_ITEM, stock)) : t.pdp.inCart(inCart)}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button size="lg" className="flex-1" disabled={soldOut || limitReached} loading={add.isPending} onClick={addToCart}>
          <ShoppingBag aria-hidden />
          {soldOut ? t.product.outOfStock : t.product.addToCart}
        </Button>
        <WishlistButton productId={product.id} productName={product.name} className="size-14 shrink-0 border-2 border-ink-800 shadow-sticker" />
      </div>
    </div>
  );
}
