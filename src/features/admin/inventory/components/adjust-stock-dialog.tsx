"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, ModalContent } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField, Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { applyServerError } from "@/lib/form-errors";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { adjustStockAction } from "../actions";
import { ADJUST_REASONS, adjustStockSchema, previewStock, type AdjustStock, type AdjustStockInput } from "../schemas";

const i = t.admin.inventory;
const d = i.dialog;

interface AdjustStockButtonProps {
  variantId: string;
  sku: string;
  label: string;
  stock: number;
  size?: "sm" | "md";
}

/** Opens the adjustment form for one variant. */
export function AdjustStockButton({ variantId, sku, label, stock, size = "sm" }: AdjustStockButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="secondary" size={size} onClick={() => setOpen(true)}>
        <SlidersHorizontal aria-hidden />
        {i.adjust}
        <span className="sr-only">（{label}）</span>
      </Button>
      {open && <AdjustStockForm variantId={variantId} sku={sku} label={label} stock={stock} onDone={() => setOpen(false)} />}
    </Dialog>
  );
}

function AdjustStockForm({ variantId, sku, label, stock, onDone }: Omit<AdjustStockButtonProps, "size"> & { onDone: () => void }) {
  const router = useRouter();
  const formId = useId();
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<AdjustStockInput, unknown, AdjustStock>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: { variantId, reason: "restock", quantity: "", note: "" },
  });
  const [reason, quantity] = useWatch({ control, name: ["reason", "quantity"] });
  const n = /^\d{1,5}$/.test(quantity ?? "") ? Number(quantity) : null;
  const next = n === null ? null : previewStock(stock, reason ?? "restock", n);

  const onSubmit = handleSubmit(async () => {
    const result = await adjustStockAction(getValues());
    if (!result.ok) {
      applyServerError(setError, result.error, ["quantity", "note"]);
      toast({ tone: "error", title: result.error.message });
      return;
    }
    toast({ tone: "success", title: i.toast.adjusted(sku, result.data.stock) });
    onDone();
    router.refresh();
  });

  return (
    <ModalContent
      title={d.title}
      description={`${label}・${sku}・${d.current(stock)}`}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary">{d.cancel}</Button>
          </DialogClose>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {d.submit}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}
        <input type="hidden" {...register("variantId")} />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-display text-body-sm font-bold text-fg-strong">{d.type}</legend>
          <div className="grid grid-cols-3 gap-2">
            {ADJUST_REASONS.map((r) => (
              <label
                key={r}
                className={cn(
                  "flex cursor-pointer items-center justify-center rounded-md border-2 px-2 py-2.5 text-body-sm font-bold whitespace-nowrap transition-colors",
                  "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                  reason === r ? "border-primary bg-sakura-50 text-sakura-800" : "border-line text-fg hover:border-ink-400",
                )}
              >
                <input type="radio" value={r} {...register("reason")} className="sr-only" />
                {d.types[r].label}
              </label>
            ))}
          </div>
          <p className="text-caption text-fg-muted">{d.types[reason ?? "restock"].hint}</p>
        </fieldset>

        <FormField label={reason === "manual_correction" ? d.countQuantity : d.quantity} error={errors.quantity?.message} required>
          {(field) => <Input {...field} {...register("quantity")} inputMode="numeric" maxLength={5} autoComplete="off" />}
        </FormField>

        <p role="status" className={cn("rounded-md bg-surface-muted px-3 py-2 text-body-sm font-bold tabular-nums", next !== null && next < 0 && "text-danger")}>
          {d.preview(stock, next ?? stock)}
        </p>

        <FormField label={d.note} error={errors.note?.message}>
          {(field) => <Input {...field} {...register("note")} placeholder={d.notePlaceholder} maxLength={200} />}
        </FormField>
      </form>
    </ModalContent>
  );
}
