"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { updatePasswordAction } from "../actions";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";
import { FormAlert } from "@/components/ui/form-alert";
import { PasswordInput } from "./password-input";
import { applyServerError } from "@/lib/form-errors";

/** Shown only with a valid recovery session (checked by the page and again by the action). */
export function ResetPasswordForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await updatePasswordAction(values);
    if (result && !result.ok) applyServerError(setError, result.error, ["password", "confirmPassword"]);
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}
      <FormField label={t.auth.newPassword} hint={t.auth.passwordHint} error={errors.password?.message} required>
        {(field) => <PasswordInput autoComplete="new-password" {...field} {...register("password")} />}
      </FormField>
      <FormField label={t.auth.confirmPassword} error={errors.confirmPassword?.message} required>
        {(field) => <PasswordInput autoComplete="new-password" {...field} {...register("confirmPassword")} />}
      </FormField>
      <Button type="submit" size="lg" block loading={isSubmitting}>
        {t.auth.reset.submit}
      </Button>
    </form>
  );
}
