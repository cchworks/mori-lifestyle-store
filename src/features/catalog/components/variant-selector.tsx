"use client";

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ProductVariant } from "../types";

interface VariantSelectorProps {
  name: string;
  /** Option label, e.g. 「尺寸」 */
  legend: string;
  variants: readonly ProductVariant[];
  value: string;
  onChange: (variantId: string) => void;
}

/**
 * Native radio group styled as chips: arrow keys, focus and screen-reader
 * semantics come from the browser. Sold-out options stay visible but disabled.
 */
export function VariantSelector({ name, legend, variants, value, onChange }: VariantSelectorProps) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-display text-body-sm font-extrabold text-fg-strong">
        {t.pdp.selectOption(legend)}
      </legend>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => {
          const soldOut = v.stock <= 0;
          return (
            <label key={v.id} className={cn("relative", soldOut ? "cursor-not-allowed" : "cursor-pointer")}>
              <input
                type="radio"
                name={name}
                value={v.id}
                checked={value === v.id}
                disabled={soldOut}
                onChange={() => onChange(v.id)}
                aria-label={soldOut ? t.pdp.variantSoldOut(v.name) : undefined}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border-2 px-4 text-body-sm font-bold whitespace-nowrap transition-[background-color,border-color,box-shadow]",
                  "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
                  soldOut
                    ? "border-dashed border-ink-300 text-fg-subtle line-through"
                    : "border-ink-400 bg-surface text-fg hover:border-ink-800 peer-checked:border-ink-800 peer-checked:bg-sakura-100 peer-checked:text-fg-strong peer-checked:shadow-sticker",
                )}
              >
                {v.name}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
