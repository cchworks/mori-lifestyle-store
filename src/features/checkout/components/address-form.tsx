"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Checkbox, FormField, Input, Select } from "@/components/ui/input";
import { applyServerError } from "@/lib/form-errors";
import { t } from "@/lib/i18n";
import { TAIWAN_CITIES } from "@/lib/taiwan";
import { saveAddressAction } from "../actions";
import { saveAddressSchema, type SaveAddress, type SaveAddressInput } from "../schemas";
import type { SavedAddress } from "../types";

interface AddressFormProps {
  defaultContact: { name: string; phone: string };
  /** First address becomes the default automatically */
  isFirst: boolean;
  onSaved: (address: SavedAddress) => void;
  onCancel?: () => void;
}

const FIELDS = ["recipientName", "phone", "postalCode", "city", "district", "addressLine"] as const;

/** Adds an address to the member's address book (validated here and again in the Server Action). */
export function AddressForm({ defaultContact, isFirst, onSaved, onCancel }: AddressFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SaveAddressInput, unknown, SaveAddress>({
    resolver: zodResolver(saveAddressSchema),
    defaultValues: {
      recipientName: defaultContact.name,
      phone: defaultContact.phone,
      postalCode: "",
      city: "" as SaveAddressInput["city"],
      district: "",
      addressLine: "",
      makeDefault: isFirst,
    },
  });

  // A nested <form> is invalid inside the checkout form, so this is a group submitted by its button.
  const onSubmit = handleSubmit(async (values) => {
    const result = await saveAddressAction(values);
    if (!result.ok) {
      applyServerError(setError, result.error, FIELDS);
      return;
    }
    onSaved(result.data);
  });

  return (
    <div role="group" aria-label={t.checkout.addresses.add} className="flex flex-col gap-4 rounded-lg border-2 border-dashed border-line p-4 sm:p-5">
      {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label={t.address.recipientName} error={errors.recipientName?.message} required>
          {(field) => <Input autoComplete="shipping name" {...field} {...register("recipientName")} />}
        </FormField>
        <FormField label={t.address.phone} error={errors.phone?.message} required>
          {(field) => <Input type="tel" inputMode="tel" autoComplete="shipping tel-national" placeholder="0912-345-678" {...field} {...register("phone")} />}
        </FormField>
      </div>
      <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-4 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]">
        <FormField label={t.address.postalCode} error={errors.postalCode?.message} required>
          {(field) => <Input inputMode="numeric" autoComplete="shipping postal-code" maxLength={5} {...field} {...register("postalCode")} />}
        </FormField>
        <FormField label={t.address.city} error={errors.city?.message} required>
          {(field) => (
            <Select autoComplete="shipping address-level1" {...field} {...register("city")}>
              <option value="">{t.address.cityPlaceholder}</option>
              {TAIWAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label={t.address.district} error={errors.district?.message} required className="col-span-2 sm:col-span-1">
          {(field) => <Input autoComplete="shipping address-level2" {...field} {...register("district")} />}
        </FormField>
      </div>
      <FormField label={t.address.addressLine} error={errors.addressLine?.message} required>
        {(field) => <Input autoComplete="shipping address-line1" placeholder={t.address.addressLinePlaceholder} {...field} {...register("addressLine")} />}
      </FormField>
      <Checkbox label={t.checkout.addresses.makeDefault} {...register("makeDefault")} />
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={onSubmit} loading={isSubmitting}>
          {t.checkout.addresses.save}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t.checkout.addresses.cancelAdd}
          </Button>
        )}
      </div>
    </div>
  );
}
