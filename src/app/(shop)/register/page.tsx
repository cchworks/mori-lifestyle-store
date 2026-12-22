import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, AuthFormSkeleton } from "@/features/auth/components/auth-card";
import { RegisterForm } from "@/features/auth/components/register-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.auth.register.metaTitle, robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthCard
      mood="happy"
      eyebrow={{ jp: t.auth.register.eyebrowJp, label: t.auth.register.eyebrow }}
      title={t.auth.register.title}
      body={t.auth.register.body}
      footer={
        <>
          {t.auth.register.hasAccount}{" "}
          <Link href="/login" className="font-bold text-primary underline-offset-4 hover:underline">
            {t.auth.register.toLogin}
          </Link>
        </>
      }
    >
      <Suspense fallback={<AuthFormSkeleton fields={4} />}>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
