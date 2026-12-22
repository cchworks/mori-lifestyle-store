"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Moko } from "@/components/illustrations/moko";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { signUpAction } from "../actions";
import { signUpSchema, type SignUpInput } from "../schemas";
import { FormAlert } from "@/components/ui/form-alert";
import { PasswordInput } from "./password-input";
import { applyServerError } from "@/lib/form-errors";

const FIELDS = ["displayName", "email", "password", "confirmPassword"] as const;

export function RegisterForm() {
  const next = useSearchParams().get("next") ?? undefined;
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: "", email: "", password: "", confirmPassword: "", next },
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await signUpAction({ ...values, next });
    if (!result) return; // signed in straight away → server redirect
    if (result.ok) setSentTo(result.data.email);
    else applyServerError(setError, result.error, FIELDS);
  });

  if (sentTo) return <EmailSent email={sentTo} />;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}

      <FormField label={t.auth.displayName} error={errors.displayName?.message} required>
        {(field) => <Input autoComplete="nickname" placeholder={t.auth.displayNamePlaceholder} {...field} {...register("displayName")} />}
      </FormField>

      <FormField label={t.auth.email} error={errors.email?.message} required>
        {(field) => (
          <Input type="email" autoComplete="email" inputMode="email" placeholder={t.auth.emailPlaceholder} {...field} {...register("email")} />
        )}
      </FormField>

      <FormField label={t.auth.password} hint={t.auth.passwordHint} error={errors.password?.message} required>
        {(field) => <PasswordInput autoComplete="new-password" {...field} {...register("password")} />}
      </FormField>

      <FormField label={t.auth.confirmPassword} error={errors.confirmPassword?.message} required>
        {(field) => <PasswordInput autoComplete="new-password" {...field} {...register("confirmPassword")} />}
      </FormField>

      <p className="text-caption tracking-normal text-fg-muted">{t.auth.register.terms}</p>

      <Button type="submit" size="lg" block loading={isSubmitting}>
        {t.auth.register.submit}
      </Button>
    </form>
  );
}

function EmailSent({ email }: { email: string }) {
  const [before, value, after] = t.auth.register.sentBody(email);
  return (
    <div role="status" className="flex flex-col items-center gap-3 text-center">
      <Moko mood="love" className="w-20" />
      <p className="font-display text-h3 font-extrabold">{t.auth.register.sentTitle}</p>
      <p className="text-body text-fg-muted">
        {before}
        <strong className="break-all text-fg">{value}</strong>
        {after}
      </p>
      <p className="text-body-sm text-fg-subtle">{t.auth.register.sentHint}</p>
    </div>
  );
}
