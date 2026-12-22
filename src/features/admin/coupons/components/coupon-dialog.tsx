"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DialogClose, ModalContent } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { Checkbox, FormField, Input, Select } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { applyServerError } from "@/lib/form-errors";
import { toTaipeiInputValue } from "@/lib/format";
import { t } from "@/lib/i18n";
import { saveCouponAction } from "../actions";
import { couponFormSchema, DISCOUNT_TYPES, type CouponForm, type CouponFormInput } from "../schemas";
import type { AdminCoupon } from "../types";

const c = t.admin.coupons;
const f = c.form;

const str = (n: number | null) => (n === null ? "" : String(n));

const toDefaults = (coupon: AdminCoupon | null): CouponFormInput =>
  coupon
    ? {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: String(coupon.discountValue),
        maxDiscount: str(coupon.maxDiscount),
        minSubtotal: String(coupon.minSubtotal),
        usageLimit: str(coupon.usageLimit),
        perUserLimit: String(coupon.perUserLimit),
        startsAt: coupon.startsAt ? toTaipeiInputValue(coupon.startsAt) : "",
        endsAt: coupon.endsAt ? toTaipeiInputValue(coupon.endsAt) : "",
        isActive: coupon.isActive,
      }
    : {
        code: "",
        description: "",
        discountType: "percentage",
        discountValue: "",
        maxDiscount: "",
        minSubtotal: "0",
        usageLimit: "",
        perUserLimit: "1",
        startsAt: "",
        endsAt: "",
        isActive: true,
      };

const FIELDS = ["code", "description", "discountValue", "maxDiscount", "minSubtotal", "usageLimit", "perUserLimit", "startsAt", "endsAt"] as const;

/** Create / edit form inside a modal; mounted when the dialog opens. */
export function CouponDialogContent({ coupon, onDone }: { coupon: AdminCoupon | null; onDone: () => void }) {
  const router = useRouter();
  const formId = useId();
  const codeLocked = (coupon?.orderCount ?? 0) > 0;
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<CouponFormInput, unknown, CouponForm>({ resolver: zodResolver(couponFormSchema), defaultValues: toDefaults(coupon) });
  const type = useWatch({ control, name: "discountType" });

  // The action re-parses the raw input with the same schema (validate twice).
  const onSubmit = handleSubmit(async () => {
    const result = await saveCouponAction(coupon?.id ?? null, getValues());
    if (!result.ok) {
      applyServerError(setError, result.error, FIELDS);
      toast({ tone: "error", title: result.error.message });
      return;
    }
    toast({ tone: "success", title: coupon ? c.toast.saved : c.toast.created });
    onDone();
    router.refresh();
  });

  return (
    <ModalContent
      title={coupon ? c.editTitle(coupon.code) : c.newTitle}
      description={coupon ? f.usedSoFar(coupon.usageCount) : undefined}
      className="sm:max-w-xl"
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary">{c.cancel}</Button>
          </DialogClose>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {coupon ? f.save : f.create}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}

        <FormField label={f.code} hint={codeLocked ? f.codeLocked : f.codeHint} error={errors.code?.message} required>
          {(field) => (
            <Input {...field} {...register("code")} readOnly={codeLocked} className="font-mono uppercase" autoCapitalize="characters" spellCheck={false} maxLength={30} />
          )}
        </FormField>
        <FormField label={f.description} hint={f.descriptionHint} error={errors.description?.message}>
          {(field) => <Input {...field} {...register("description")} maxLength={200} />}
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label={f.type}>
            {(field) => (
              <Select {...field} {...register("discountType")}>
                {DISCOUNT_TYPES.map((x) => (
                  <option key={x} value={x}>
                    {f.types[x]}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField
            label={type === "percentage" ? f.percentValue : f.amountValue}
            hint={type === "percentage" ? f.percentHint : undefined}
            error={errors.discountValue?.message}
            required
          >
            {(field) => <Input {...field} {...register("discountValue")} inputMode="numeric" maxLength={7} />}
          </FormField>
          {type === "percentage" && (
            <FormField label={f.maxDiscount} error={errors.maxDiscount?.message}>
              {(field) => <Input {...field} {...register("maxDiscount")} inputMode="numeric" maxLength={7} />}
            </FormField>
          )}
          <FormField label={f.minSubtotal} hint={f.minSubtotalHint} error={errors.minSubtotal?.message}>
            {(field) => <Input {...field} {...register("minSubtotal")} inputMode="numeric" maxLength={7} />}
          </FormField>
          <FormField label={f.usageLimit} hint={f.usageLimitHint} error={errors.usageLimit?.message}>
            {(field) => <Input {...field} {...register("usageLimit")} inputMode="numeric" maxLength={7} />}
          </FormField>
          <FormField label={f.perUserLimit} error={errors.perUserLimit?.message} required>
            {(field) => <Input {...field} {...register("perUserLimit")} inputMode="numeric" maxLength={3} />}
          </FormField>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">{f.periodHint}</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label={f.startsAt} error={errors.startsAt?.message}>
              {(field) => <Input {...field} {...register("startsAt")} type="datetime-local" />}
            </FormField>
            <FormField label={f.endsAt} error={errors.endsAt?.message}>
              {(field) => <Input {...field} {...register("endsAt")} type="datetime-local" />}
            </FormField>
          </div>
          <p className="text-caption text-fg-muted">{f.periodHint}</p>
        </fieldset>

        <Checkbox label={f.isActive} {...register("isActive")} />
      </form>
    </ModalContent>
  );
}
