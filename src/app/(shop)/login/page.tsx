import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard, AuthFormSkeleton } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/login-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.auth.login.metaTitle, robots: { index: false } };

export default function LoginPage() {
  return (
    <AuthCard
      eyebrow={{ jp: t.auth.login.eyebrowJp, label: t.auth.login.eyebrow }}
      title={t.auth.login.title}
      body={t.auth.login.body}
      footer={
        <>
          {t.auth.login.noAccount}{" "}
          <Link href="/register" className="font-bold text-primary underline-offset-4 hover:underline">
            {t.auth.login.toRegister}
          </Link>
        </>
      }
    >
      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
