import { Truck } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/money";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function FreeShippingProgress({ subtotal, className }: { subtotal: number; className?: string }) {
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const unlocked = remaining === 0;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p className="text-body-sm font-semibold" aria-live="polite">
        {unlocked ? (
          <span className="text-success">{t.cart.freeShippingUnlocked}</span>
        ) : (
          <FreeShippingMessage amount={formatPrice(remaining)} />
        )}
      </p>
      <div
        role="progressbar"
        aria-label={t.cart.freeShippingProgress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="relative h-3 rounded-full bg-surface-sunken"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500 ease-soft",
            unlocked ? "bg-matcha-400" : "bg-[repeating-linear-gradient(-45deg,var(--color-sakura-400)_0_8px,var(--color-sakura-300)_8px_16px)]",
          )}
          style={{ width: `${pct}%` }}
        />
        <span
          aria-hidden
          className="absolute top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink-800 bg-surface transition-[left] duration-500 ease-soft"
          style={{ left: `clamp(14px, ${pct}%, calc(100% - 14px))` }}
        >
          <Truck className="size-3.5" strokeWidth={2.4} />
        </span>
      </div>
    </div>
  );
}

function FreeShippingMessage({ amount }: { amount: string }) {
  const [before, value, after] = t.cart.freeShippingRemaining(amount);
  return (
    <>
      {before}
      <strong className="font-extrabold whitespace-nowrap text-primary">{value}</strong>
      {after}
    </>
  );
}
