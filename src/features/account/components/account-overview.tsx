import Link from "next/link";
import { Moko } from "@/components/illustrations/moko";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { SignOutButton } from "@/features/auth";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getMyProfile } from "../queries";
import { ProfileForm } from "./profile-form";

type Notice = "welcome" | "password" | null;

/** Per-request member area (reads the session) — render inside <Suspense>. */
export async function AccountOverview({ notice }: { notice: Notice }) {
  const profile = await getMyProfile();

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
      <div className="flex flex-col gap-6">
        {notice === "welcome" && <FormAlert tone="success">{t.account.welcome}</FormAlert>}
        {notice === "password" && <FormAlert tone="success">{t.account.passwordUpdated}</FormAlert>}

        <section aria-labelledby="profile-title" className="rounded-xl bg-surface p-5 shadow-soft sm:p-8">
          <div className="mb-6 flex items-center gap-4">
            <Moko mood="happy" className="w-14 shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-display text-h3 font-extrabold">{t.account.greeting(profile.displayName)}</p>
              <p className="text-body-sm text-fg-muted">{t.account.memberSince(formatDate(profile.createdAt))}</p>
            </div>
          </div>
          <h2 id="profile-title" className="font-display text-body-lg font-extrabold">
            {t.account.profileTitle}
          </h2>
          <p className="mb-5 text-body-sm text-fg-muted">{t.account.profileBody}</p>
          <ProfileForm profile={profile} />
        </section>
      </div>

      <aside className="flex flex-col gap-6">
        <section aria-labelledby="security-title" className="flex flex-col items-start gap-3 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
          <h2 id="security-title" className="font-display text-body-lg font-extrabold">
            {t.account.securityTitle}
          </h2>
          <p className="text-body-sm text-fg-muted">{t.account.changePasswordBody}</p>
          <Link href="/reset-password" className="text-body-sm font-bold text-primary underline-offset-4 hover:underline">
            {t.account.changePassword}
          </Link>
          <SignOutButton />
        </section>

        <section aria-labelledby="orders-title" className="flex flex-col items-start gap-3 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
          <h2 id="orders-title" className="font-display text-body-lg font-extrabold">
            {t.account.ordersTitle}
          </h2>
          <p className="text-body-sm text-fg-muted">{t.account.ordersBody}</p>
          <Link href="/account/orders" className="text-body-sm font-bold text-primary underline-offset-4 hover:underline">
            {t.account.ordersLink}
          </Link>
        </section>

        <section aria-labelledby="wishlist-title" className="flex flex-col items-start gap-3 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
          <h2 id="wishlist-title" className="font-display text-body-lg font-extrabold">
            {t.account.wishlistTitle}
          </h2>
          <p className="text-body-sm text-fg-muted">{t.account.wishlistBody}</p>
          <Link href="/account/wishlist" className="text-body-sm font-bold text-primary underline-offset-4 hover:underline">
            {t.account.wishlistLink}
          </Link>
        </section>

        <section aria-labelledby="soon-title" className="rounded-xl border-2 border-dashed border-line p-5 sm:p-6">
          <h2 id="soon-title" className="font-display text-body-lg font-extrabold">
            {t.account.comingSoonTitle}
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {t.account.comingSoon.map((label) => (
              <li key={label} className="rounded-full bg-surface-sunken px-3 py-1 text-body-sm font-bold whitespace-nowrap text-fg-muted">
                {label}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-body-sm text-fg-muted">{t.account.comingSoonBody}</p>
        </section>
      </aside>
    </div>
  );
}

export function AccountOverviewSkeleton() {
  return (
    <div role="status" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-[30rem] rounded-xl" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}
