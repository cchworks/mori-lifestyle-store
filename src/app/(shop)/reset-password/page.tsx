import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AuthCard, AuthFormSkeleton } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.auth.reset.metaTitle, robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <AuthCard
      mood="love"
      eyebrow={{ jp: t.auth.reset.eyebrowJp, label: t.auth.reset.eyebrow }}
      title={t.auth.reset.title}
      body={t.auth.reset.body}
    >
      <Suspense fallback={<AuthFormSkeleton />}>
        <ResetPasswordGate />
      </Suspense>
    </AuthCard>
  );
}

/** The recovery link signs the user in (via /auth/callback or /auth/confirm); without that session the link has expired. */
async function ResetPasswordGate() {
  const user = await getCurrentUser();
  if (user) return <ResetPasswordForm />;

  return (
    <div role="status" className="flex flex-col items-start gap-3">
      <p className="font-display text-h3 font-extrabold">{t.auth.reset.expiredTitle}</p>
      <p className="text-body text-fg-muted">{t.auth.reset.expiredBody}</p>
      <Button asChild variant="secondary">
        <Link href="/forgot-password">{t.auth.reset.requestAgain}</Link>
      </Button>
    </div>
  );
}
