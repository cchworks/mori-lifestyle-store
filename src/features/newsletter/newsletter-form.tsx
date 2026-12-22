"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, m } from "motion/react";
import { useForm } from "react-hook-form";
import { Moko } from "@/components/illustrations/moko";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { newsletterSchema, type NewsletterInput } from "./schema";

/** MOCK submit — becomes a Server Action writing to `newsletter_subscribers` (PRD FR-HOME-06). */
async function subscribe(data: NewsletterInput) {
  await new Promise((r) => setTimeout(r, 900));
  return data;
}

export function NewsletterForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
    getValues,
    reset,
  } = useForm<NewsletterInput>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  return (
    <div className="relative min-h-[8.5rem]">
      <AnimatePresence mode="wait" initial={false}>
        {isSubmitSuccessful ? (
          <m.div
            key="done"
            role="status"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-4 rounded-lg bg-surface p-4 shadow-soft"
          >
            <Moko mood="love" className="w-16 shrink-0" />
            <div className="flex flex-col items-start gap-1">
              <p className="font-display text-body-lg font-extrabold">{t.home.newsletter.successTitle}</p>
              <SuccessBody email={getValues("email")} />
              <Button variant="link" size="sm" onClick={() => reset()}>
                {t.home.newsletter.useAnother}
              </Button>
            </div>
          </m.div>
        ) : (
          <m.form
            key="form"
            exit={{ opacity: 0 }}
            noValidate
            onSubmit={handleSubmit(subscribe)}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <FormField label={t.home.newsletter.emailLabel} error={errors.email?.message} className="flex-1 [&>label]:sr-only">
                {(field) => (
                  <Input type="email" autoComplete="email" inputMode="email" placeholder={t.home.newsletter.emailPlaceholder} {...field} {...register("email")} />
                )}
              </FormField>
              <Button type="submit" size="md" loading={isSubmitting} className="h-12 sm:px-7">
                {t.home.newsletter.submit}
              </Button>
            </div>
            <p className="text-caption tracking-normal text-fg-muted">
              {t.home.newsletter.fineprint}
            </p>
          </m.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function SuccessBody({ email }: { email: string }) {
  const [before, value, after] = t.home.newsletter.successBody(email);
  return (
    <p className="text-body-sm text-fg-muted">
      {before}
      <strong className="break-all text-fg">{value}</strong>
      {after}
    </p>
  );
}
