"use client";

import { TicketPercent, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { couponCodeSchema } from "../schemas";
import type { CheckoutCoupon } from "../types";

interface CouponFieldProps {
  /** Code currently sent with the quote */
  code: string | undefined;
  /** What the database said about it */
  coupon: CheckoutCoupon | null;
  checking: boolean;
  onApply: (code: string | undefined) => void;
}

/** The discount itself is computed by quote_checkout / place_order; this only collects the code. */
export function CouponField({ code, coupon, checking, onApply }: CouponFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState(code ?? "");
  const [formatError, setFormatError] = useState<string | null>(null);
  const message = formatError ?? (coupon && !coupon.applied && !checking ? coupon.message : null);

  if (code && coupon?.applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg bg-success-soft px-4 py-3" role="status">
        <span className="flex items-center gap-2 text-body-sm font-bold text-success">
          <TicketPercent className="size-5" aria-hidden />
          {t.checkout.coupon.applied(coupon.code)}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setDraft("");
            onApply(undefined);
          }}
        >
          <X aria-hidden />
          {t.checkout.coupon.remove}
        </Button>
      </div>
    );
  }

  const apply = () => {
    const parsed = couponCodeSchema.safeParse(draft);
    if (!parsed.success) {
      setFormatError(parsed.error.issues[0]?.message ?? t.checkout.coupon.invalidFormat);
      return;
    }
    setFormatError(null);
    setDraft(parsed.data);
    onApply(parsed.data);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-display text-body-sm font-bold text-fg-strong">
        {t.checkout.coupon.label}
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder={t.checkout.coupon.placeholder}
          aria-invalid={message ? true : undefined}
          aria-describedby={`${id}-msg`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            }
          }}
          className="uppercase"
        />
        <Button type="button" variant="secondary" className="h-12" onClick={apply} loading={checking && draft.trim().toUpperCase() === code}>
          {t.checkout.coupon.apply}
        </Button>
      </div>
      <p id={`${id}-msg`} className={message ? "text-body-sm font-semibold text-danger" : "text-body-sm text-fg-muted"} role={message ? "alert" : undefined}>
        {message ?? t.checkout.coupon.hint}
      </p>
    </div>
  );
}
