"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { signInAction } from "../actions";
import { signInSchema, type SignInInput } from "../schemas";
import { FormAlert } from "@/components/ui/form-alert";
import { PasswordInput } from "./password-input";
import { applyServerError } from "@/lib/form-errors";

/** Reads ?next= and ?error= — render inside <Suspense>. `next` is re-checked on the server. */
export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const linkError = searchParams.get("error") === "link";

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", next },
  });

  const onSubmit = handleSubmit(async (values) => {
    // Success redirects on the server; only failures come back.
    const result = await signInAction({ ...values, next });
    if (result && !result.ok) applyServerError(setError, result.error, ["email", "password"]);
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {linkError && !errors.root?.server && (
        <FormAlert>
          <strong className="block">{t.auth.callbackError.title}</strong>
          <span className="font-normal">{t.auth.callbackError.body}</span>
        </FormAlert>
      )}
      {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}

      <FormField label={t.auth.email} error={errors.email?.message} required>
        {(field) => (
          <Input type="email" autoComplete="email" inputMode="email" placeholder={t.auth.emailPlaceholder} {...field} {...register("email")} />
        )}
      </FormField>

      <div className="flex flex-col gap-1.5">
        <FormField label={t.auth.password} error={errors.password?.message} required>
          {(field) => <PasswordInput autoComplete="current-password" {...field} {...register("password")} />}
        </FormField>
        <Link href="/forgot-password" className="self-end text-body-sm font-bold text-primary underline-offset-4 hover:underline">
          {t.auth.login.forgot}
        </Link>
      </div>

      <Button type="submit" size="lg" block loading={isSubmitting}>
        {t.auth.login.submit}
      </Button>
    </form>
  );
}
