import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { getIsAdmin } from "@/lib/auth";
import { t } from "@/lib/i18n";

/**
 * Header link to the back office, rendered only for admins. Reads the session,
 * so it sits in its own <Suspense> and the page shell stays static. It is a
 * convenience: /admin is guarded by Proxy, the pages and the database.
 */
export async function AdminShortcut() {
  if (!(await getIsAdmin())) return null;
  return (
    <Link
      href="/admin"
      className="relative grid size-11 place-items-center rounded-full text-fg-strong transition-colors hover:bg-sakura-100 [&>svg]:size-[22px]"
      aria-label={t.nav.admin}
      title={t.nav.admin}
    >
      <LayoutDashboard strokeWidth={2.2} aria-hidden />
    </Link>
  );
}
