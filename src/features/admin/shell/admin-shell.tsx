import { Store } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { SignOutButton } from "@/features/auth";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { t } from "@/lib/i18n";
import { AdminMobileMenu } from "./admin-mobile-menu";
import { AdminNav } from "./admin-nav";

/**
 * Back-office chrome, separate from the storefront (no shop header/footer).
 * Static shell; the admin check and anything per-user streams in behind Suspense.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas lg:flex-row">
      <a href="#admin-main" className="sr-only z-50 rounded-md bg-surface px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        {t.admin.skipToContent}
      </a>

      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r-2 border-dashed border-line bg-surface px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="flex items-center gap-2 px-2">
          <Logo compact />
          <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-caption font-bold whitespace-nowrap text-white">{t.admin.brand}</span>
        </div>
        <nav aria-label={t.admin.menuTitle} className="flex-1 overflow-y-auto">
          <AdminNav />
        </nav>
        <Link href="/" className="flex items-center gap-2 rounded-md px-3 py-2 text-body-sm font-bold text-fg-muted hover:bg-surface-sunken">
          <Store className="size-4" aria-hidden />
          {t.admin.backToShop}
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b-2 border-dashed border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <AdminMobileMenu />
          <div className="flex items-center gap-2 lg:hidden">
            <Logo compact />
            <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-caption font-bold whitespace-nowrap text-white">{t.admin.brand}</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Suspense fallback={<Skeleton className="h-5 w-28 rounded-full" />}>
              <AdminIdentity />
            </Suspense>
          </div>
        </header>
        <main id="admin-main" className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/** Name of the signed-in admin + sign out. Also enforces the admin check. */
async function AdminIdentity() {
  const user = await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  return (
    <>
      <span className="hidden max-w-48 truncate text-body-sm font-bold text-fg-muted sm:inline">
        {t.admin.signedInAs(data?.display_name ?? user.email ?? "")}
      </span>
      <SignOutButton />
    </>
  );
}

/** Wraps every admin page: nothing below renders unless the caller is an admin. */
export async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
