"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Moko } from "@/components/illustrations/moko";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { requestPasswordResetAction } from "../actions";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas";
import { FormAlert } from "@/components/ui/form-alert";
import { applyServerError } from "@/lib/form-errors";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit(async (values) => {
    const result = await requestPasswordResetAction(values);
    if (result.ok) setSentTo(result.data.email);
    else applyServerError(setError, result.error, ["email"]);
  });

  if (sentTo) {
    const [before, value, after] = t.auth.forgot.sentBody(sentTo);
    return (
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <Moko mood="happy" className="w-20" />
        <p className="font-display text-h3 font-extrabold">{t.auth.forgot.sentTitle}</p>
        <p className="text-body text-fg-muted">
          {before}
          <strong className="break-all text-fg">{value}</strong>
          {after}
        </p>
        <p className="text-body-sm text-fg-subtle">{t.auth.register.sentHint}</p>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}
      <FormField label={t.auth.email} error={errors.email?.message} required>
        {(field) => (
          <Input type="email" autoComplete="email" inputMode="email" placeholder={t.auth.emailPlaceholder} {...field} {...register("email")} />
        )}
      </FormField>
      <Button type="submit" size="lg" block loading={isSubmitting}>
        {t.auth.forgot.submit}
      </Button>
    </form>
  );
}
