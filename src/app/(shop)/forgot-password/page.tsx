import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.auth.forgot.metaTitle, robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      mood="confused"
      eyebrow={{ jp: t.auth.forgot.eyebrowJp, label: t.auth.forgot.eyebrow }}
      title={t.auth.forgot.title}
      body={t.auth.forgot.body}
      footer={
        <Link href="/login" className="font-bold text-primary underline-offset-4 hover:underline">
          {t.auth.forgot.backToLogin}
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
