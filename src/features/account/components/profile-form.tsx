"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";
import { applyServerError } from "@/lib/form-errors";
import { t } from "@/lib/i18n";
import { updateProfileAction } from "../actions";
import { profileUpdateSchema, type ProfileUpdate, type ProfileUpdateInput } from "../schemas";
import type { Profile } from "../types";

export function ProfileForm({ profile }: { profile: Profile }) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileUpdateInput, unknown, ProfileUpdate>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: { displayName: profile.displayName, phone: profile.phone ?? "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await updateProfileAction(values);
    if (!result.ok) {
      applyServerError(setError, result.error, ["displayName", "phone"]);
      return;
    }
    reset({ displayName: result.data.displayName, phone: result.data.phone ?? "" });
    toast({ tone: "success", title: t.account.saved });
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}

      <FormField label={t.account.email} hint={t.account.emailHint}>
        {(field) => <Input type="email" value={profile.email ?? ""} readOnly disabled {...field} />}
      </FormField>

      <FormField label={t.account.displayName} error={errors.displayName?.message} required>
        {(field) => <Input autoComplete="nickname" {...field} {...register("displayName")} />}
      </FormField>

      <FormField label={t.account.phone} hint={t.account.phoneHint} error={errors.phone?.message}>
        {(field) => <Input type="tel" autoComplete="tel-national" inputMode="tel" placeholder="0912-345-678" {...field} {...register("phone")} />}
      </FormField>

      <Button type="submit" className="self-start" loading={isSubmitting} disabled={!isDirty}>
        {t.account.save}
      </Button>
    </form>
  );
}
