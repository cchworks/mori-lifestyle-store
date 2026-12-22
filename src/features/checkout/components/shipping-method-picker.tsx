"use client";

import { Store, Truck } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { SHIPPING_METHODS, type ShippingMethod } from "../schemas";

/** Display-only fees; the charged fee always comes from the database quote. */
const FEES: Record<ShippingMethod, number> = { home_delivery: 80, convenience_store: 60 };
const ICONS = { home_delivery: Truck, convenience_store: Store } as const;

interface ShippingMethodPickerProps {
  value: ShippingMethod;
  onChange: (method: ShippingMethod) => void;
  freeShippingThreshold: number;
}

export function ShippingMethodPicker({ value, onChange, freeShippingThreshold }: ShippingMethodPickerProps) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">{t.checkout.steps.shipping}</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SHIPPING_METHODS.map((method) => {
          const Icon = ICONS[method];
          const fee = formatPrice(FEES[method]);
          const checked = value === method;
          return (
            <label
              key={method}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border-2 bg-surface p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                checked ? "border-primary bg-primary-soft" : "border-line hover:border-ink-400",
              )}
            >
              <input
                type="radio"
                name="shippingMethod"
                value={method}
                checked={checked}
                onChange={() => onChange(method)}
                className="mt-1 size-5 shrink-0 accent-primary"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-2 font-display font-bold text-fg-strong">
                  <Icon className="size-5" aria-hidden />
                  <span className="whitespace-nowrap">{t.checkout.method[method]}</span>
                </span>
                <span className="text-body-sm text-fg-muted">
                  {method === "home_delivery" ? t.checkout.method.homeHint(fee) : t.checkout.method.storeHint(fee)}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="text-body-sm text-fg-muted">{t.checkout.method.freeAbove(formatPrice(freeShippingThreshold))}</p>
    </fieldset>
  );
}
