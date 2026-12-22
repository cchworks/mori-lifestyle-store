"use client";

import { Minus, Plus } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  /** Used in the accessible labels, e.g. "Sakura Mug" */
  itemName?: string;
  className?: string;
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  size = "md",
  itemName,
  className,
}: QuantityStepperProps) {
  // Roll direction for the number animation, derived from the previous value
  // (React's "adjust state when a prop changes" pattern — works for external updates too).
  const [prev, setPrev] = useState(value);
  const [dir, setDir] = useState(1);
  if (value !== prev) {
    setPrev(value);
    setDir(value > prev ? 1 : -1);
  }

  const set = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    if (clamped === value) return;
    onChange(clamped);
  };

  const btn = cn(
    "grid place-items-center rounded-full text-fg transition-colors hover:bg-sakura-100 active:scale-90 disabled:pointer-events-none disabled:text-ink-300",
    size === "sm" ? "size-8 [&_svg]:size-3.5" : "size-10 [&_svg]:size-4",
  );

  return (
    <div
      role="group"
      aria-label={itemName ? t.quantity.of(itemName) : t.quantity.label}
      className={cn(
        "inline-flex items-center rounded-full border-2 border-line-strong bg-surface p-0.5",
        className,
      )}
    >
      <button type="button" className={btn} onClick={() => set(value - 1)} disabled={value <= min} aria-label={t.quantity.decrease(itemName)}>
        <Minus strokeWidth={3} />
      </button>
      <span
        className={cn(
          "relative grid h-full place-items-center overflow-hidden font-display font-extrabold tabular-nums",
          size === "sm" ? "w-7 text-body-sm" : "w-9 text-body",
        )}
        aria-live="polite"
        aria-atomic
      >
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <m.span
            key={value}
            custom={dir}
            initial={{ y: dir * 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: dir * -14, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            {value}
          </m.span>
        </AnimatePresence>
      </span>
      <button type="button" className={btn} onClick={() => set(value + 1)} disabled={value >= max} aria-label={t.quantity.increase(itemName)}>
        <Plus strokeWidth={3} />
      </button>
    </div>
  );
}
