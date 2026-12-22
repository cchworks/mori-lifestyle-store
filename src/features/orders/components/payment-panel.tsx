"use client";

import { CreditCard, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { toast } from "@/components/ui/toast";
import { useCartStore } from "@/features/cart";
import { t } from "@/lib/i18n";
import { payOrderSimulatedAction } from "../actions";
import { CancelOrderButton } from "./cancel-order-button";

interface PaymentPanelProps {
  orderId: string;
  orderNumber: string;
  expiresAt: string;
  /** Variants bought in this order — removed from the browser cart once paid */
  variantIds: string[];
}

function useCountdown(target: string) {
  const end = new Date(target).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.max(0, Math.floor((end - now) / 1000));
  return { left, label: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` };
}

/**
 * Simulated payment (decision A1). Success / decline are decided by the
 * buttons, but ownership, status and expiry are checked by pay_order_simulated.
 */
export function PaymentPanel({ orderId, orderNumber, expiresAt, variantIds }: PaymentPanelProps) {
  const router = useRouter();
  const removeFromCart = useCartStore((s) => s.remove);
  const { left, label } = useCountdown(expiresAt);
  const [pending, startTransition] = useTransition();
  const [declined, setDeclined] = useState(false);

  const pay = (succeed: boolean) =>
    startTransition(async () => {
      const result = await payOrderSimulatedAction({ orderId, succeed });
      if (!result.ok) {
        toast({ tone: "error", title: result.error.message });
        router.refresh();
        return;
      }
      if (result.data.outcome === "paid") {
        for (const id of variantIds) removeFromCart(id);
        toast({ tone: "success", title: t.payment.paidToast });
        router.replace(`/account/orders/${orderNumber}?paid=1`);
      } else if (result.data.outcome === "declined") {
        setDeclined(true);
        toast({ tone: "error", title: t.payment.declinedToast });
      } else {
        toast({ tone: "info", title: t.payment.expiredToast });
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-sm text-fg-muted tabular-nums" aria-live="polite">
        {left > 0 ? t.payment.expiresIn(label) : t.payment.expired}
      </p>
      {declined && <FormAlert>{t.payment.declinedToast}</FormAlert>}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="lg" onClick={() => pay(true)} loading={pending} disabled={left === 0}>
          <CreditCard aria-hidden />
          {t.payment.succeed}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => pay(false)} disabled={pending || left === 0}>
          <XCircle aria-hidden />
          {t.payment.decline}
        </Button>
        <CancelOrderButton orderId={orderId} size="lg" onCancelled={() => router.replace(`/account/orders/${orderNumber}`)} />
      </div>
    </div>
  );
}
