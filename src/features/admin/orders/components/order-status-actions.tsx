"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, ModalContent } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField, Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import type { OrderStatus } from "@/features/orders";
import { applyServerError } from "@/lib/form-errors";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { updateOrderStatusAction } from "../actions";
import { nextStatuses, refundRestocks, updateOrderStatusSchema, type AdminTarget, type UpdateOrderStatus, type UpdateOrderStatusInput } from "../schemas";

const o = t.admin.orders;

interface Props {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
}

function hintFor(from: OrderStatus, to: AdminTarget): string {
  if (to === "refunded") return refundRestocks(from) ? o.hints.refundBeforeShip : o.hints.refundAfterDelivery;
  return o.hints[to];
}

/** Only the moves the state machine allows from the current status. */
export function OrderStatusActions({ orderId, orderNumber, status }: Props) {
  const [target, setTarget] = useState<AdminTarget | null>(null);
  const targets = nextStatuses(status);

  if (targets.length === 0) return <p className="text-body-sm text-fg-muted">{o.closed}</p>;

  return (
    <div className="flex flex-col gap-3">
      {status === "pending_payment" && <p className="text-body-sm text-fg-muted">{o.pendingHint}</p>}
      <div className="flex flex-wrap gap-2">
        {targets.map((to) => {
          const destructive = to === "refunded" || to === "cancelled";
          return (
            <Button key={to} variant={destructive ? "secondary" : "primary"} className={destructive ? "text-danger" : undefined} onClick={() => setTarget(to)}>
              {o.actions[to]}
            </Button>
          );
        })}
      </div>
      <Dialog open={target !== null} onOpenChange={(open) => !open && setTarget(null)}>
        {target && <StatusForm key={target} orderId={orderId} orderNumber={orderNumber} from={status} to={target} onDone={() => setTarget(null)} />}
      </Dialog>
    </div>
  );
}

function StatusForm({ orderId, orderNumber, from, to, onDone }: { orderId: string; orderNumber: string; from: OrderStatus; to: AdminTarget; onDone: () => void }) {
  const router = useRouter();
  const formId = useId();
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<UpdateOrderStatusInput, unknown, UpdateOrderStatus>({
    resolver: zodResolver(updateOrderStatusSchema),
    defaultValues: { orderId, status: to, note: "", tracking: "" },
  });
  const destructive = to === "refunded" || to === "cancelled";

  const onSubmit = handleSubmit(async () => {
    const result = await updateOrderStatusAction(getValues());
    if (!result.ok) {
      applyServerError(setError, result.error, ["tracking", "note"]);
      toast({ tone: "error", title: result.error.message });
      if (result.error.code === "INVALID_TRANSITION") router.refresh();
      return;
    }
    toast({ tone: "success", title: o.toast.updated(orderNumber, t.orders.status[result.data.status]) });
    onDone();
    router.refresh();
  });

  return (
    <ModalContent
      title={o.actions[to]}
      description={`${orderNumber}・${o.dialog.transition(t.orders.status[from], t.orders.status[to])}`}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary">{o.dialog.back}</Button>
          </DialogClose>
          <Button type="submit" form={formId} variant={destructive ? "danger" : "primary"} loading={isSubmitting}>
            {o.actions[to]}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}
        <p className={cn("rounded-md px-3 py-2 text-body-sm font-semibold", destructive ? "bg-danger-soft text-danger" : "bg-surface-muted text-fg")}>{hintFor(from, to)}</p>
        <input type="hidden" {...register("orderId")} />
        <input type="hidden" {...register("status")} />
        {to === "shipped" && (
          <FormField label={o.dialog.tracking} error={errors.tracking?.message} required>
            {(field) => (
              <Input {...field} {...register("tracking")} placeholder={o.dialog.trackingPlaceholder} maxLength={50} autoComplete="off" spellCheck={false} className="uppercase" />
            )}
          </FormField>
        )}
        <FormField label={o.dialog.note} error={errors.note?.message}>
          {(field) => <Input {...field} {...register("note")} placeholder={o.dialog.notePlaceholder} maxLength={200} />}
        </FormField>
      </form>
    </ModalContent>
  );
}
