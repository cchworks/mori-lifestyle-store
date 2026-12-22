"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger, ModalContent } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { Moko } from "@/components/illustrations/moko";
import { t } from "@/lib/i18n";
import { cancelOrderAction } from "../actions";

/** Confirms, then cancels a pending order (stock is released in the database). */
export function CancelOrderButton({ orderId, onCancelled, size }: { orderId: string; onCancelled?: () => void; size?: "md" | "lg" }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const cancel = () =>
    startTransition(async () => {
      const result = await cancelOrderAction({ orderId });
      setOpen(false);
      if (!result.ok) {
        toast({ tone: "error", title: result.error.message });
        return;
      }
      toast({ tone: "info", title: t.payment.cancelledToast });
      onCancelled?.();
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size={size} disabled={pending}>
          {t.payment.cancel}
        </Button>
      </DialogTrigger>
      <ModalContent
        title={t.payment.cancel}
        description={t.payment.cancelConfirm}
        illustration={<Moko mood="confused" className="w-20" />}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">{t.common.close}</Button>
            </DialogClose>
            <Button variant="danger" onClick={cancel} loading={pending}>
              {t.payment.cancel}
            </Button>
          </>
        }
      />
    </Dialog>
  );
}
