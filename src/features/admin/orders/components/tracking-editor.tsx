"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, ModalContent } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField, Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { applyServerError } from "@/lib/form-errors";
import { t } from "@/lib/i18n";
import { setTrackingNumberAction } from "../actions";
import { setTrackingSchema, type SetTracking, type SetTrackingInput } from "../schemas";

const o = t.admin.orders;

/** Fix a mistyped tracking number after shipping. */
export function TrackingEditor({ orderId, orderNumber, tracking }: { orderId: string; orderNumber: string; tracking: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Pencil aria-hidden />
        {o.editTracking}
      </Button>
      {open && <TrackingForm orderId={orderId} orderNumber={orderNumber} tracking={tracking} onDone={() => setOpen(false)} />}
    </Dialog>
  );
}

function TrackingForm({ orderId, orderNumber, tracking, onDone }: { orderId: string; orderNumber: string; tracking: string; onDone: () => void }) {
  const router = useRouter();
  const formId = useId();
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<SetTrackingInput, unknown, SetTracking>({ resolver: zodResolver(setTrackingSchema), defaultValues: { orderId, tracking } });

  const onSubmit = handleSubmit(async () => {
    const result = await setTrackingNumberAction(getValues());
    if (!result.ok) {
      applyServerError(setError, result.error, ["tracking"]);
      toast({ tone: "error", title: result.error.message });
      return;
    }
    toast({ tone: "success", title: o.toast.trackingSaved });
    onDone();
    router.refresh();
  });

  return (
    <ModalContent
      title={o.editTracking}
      description={orderNumber}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary">{o.dialog.back}</Button>
          </DialogClose>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {o.dialog.save}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}
        <input type="hidden" {...register("orderId")} />
        <FormField label={o.dialog.tracking} error={errors.tracking?.message} required>
          {(field) => <Input {...field} {...register("tracking")} maxLength={50} autoComplete="off" spellCheck={false} className="uppercase" />}
        </FormField>
      </form>
    </ModalContent>
  );
}
