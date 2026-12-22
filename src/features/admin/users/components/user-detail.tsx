import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/features/orders";
import { formatDateTime, formatMobile, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { AdminCard } from "../../shell/admin-page";
import { buildAdminHref } from "../../table/pagination";
import { getAdminMember } from "../queries";
import { RoleControl } from "./role-control";
import { RoleBadge } from "./user-table";

const u = t.admin.users;

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="font-bold break-words text-fg">{children}</dd>
    </div>
  );
}

/** Per-request — render inside <Suspense>. */
export async function UserDetailPanel({ id }: { id: string }) {
  const found = await getAdminMember(id);
  if (!found) return <MemberNotFound />;
  const { member: m, orders, isSelf } = found;

  return (
    <div className="flex flex-col gap-6">
      <BackToUsers />
      <header className="flex flex-col gap-1 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-h3 font-extrabold break-all">{m.displayName}</h1>
          <RoleBadge role={m.role} />
        </div>
        <p className="text-body-sm break-all text-fg-muted">{m.email ?? "—"}</p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <AdminCard
          title={u.recentOrders}
          actions={
            m.email && orders.length > 0 ? (
              <Link href={buildAdminHref("/admin/orders", { q: m.email })} className="text-caption font-bold text-primary hover:underline">
                {u.viewAllOrders}
              </Link>
            ) : undefined
          }
        >
          {orders.length === 0 ? (
            <p className="text-body-sm text-fg-muted">{u.noOrders}</p>
          ) : (
            <ul className="flex flex-col divide-y-2 divide-dashed divide-line">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <Link href={`/admin/orders/${o.orderNumber}`} className="font-display font-bold text-fg-strong tabular-nums hover:text-primary">
                    {o.orderNumber}
                  </Link>
                  <OrderStatusBadge status={o.status} />
                  <span className="ml-auto flex items-center gap-4 text-body-sm tabular-nums">
                    <span className="text-fg-muted">{formatDateTime(o.createdAt)}</span>
                    <span className="font-bold">{formatPrice(o.total)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-1">
          <AdminCard title={u.sections.profile}>
            <dl className="flex flex-col gap-2 text-body-sm">
              <Info label={u.phone}>{m.phone ? formatMobile(m.phone) : "—"}</Info>
              <Info label={u.emailStatus}>{m.emailConfirmed ? u.confirmed : <span className="text-danger">{u.unconfirmed}</span>}</Info>
              <Info label={u.joined}>{formatDateTime(m.createdAt)}</Info>
              <Info label={u.lastSignIn}>{m.lastSignInAt ? formatDateTime(m.lastSignInAt) : u.never}</Info>
            </dl>
          </AdminCard>
          <AdminCard title={u.sections.stats}>
            <dl className="flex flex-col gap-2 text-body-sm">
              <Info label={u.columns.orders}>{u.orderCount(m.orderCount)}</Info>
              <Info label={u.columns.spent}>{formatPrice(m.totalSpent)}</Info>
            </dl>
            <p className="text-caption text-fg-muted">{u.ordersNote}</p>
          </AdminCard>
          <AdminCard title={u.sections.role}>
            <p className="text-body-sm">{u.currentRole(u.roles[m.role])}</p>
            <RoleControl userId={m.id} name={m.displayName} role={m.role} isSelf={isSelf} />
          </AdminCard>
        </div>
      </div>
    </div>
  );
}

function BackToUsers() {
  return (
    <Link href="/admin/users" className="inline-flex items-center gap-1 self-start text-body-sm font-bold text-primary underline-offset-4 hover:underline">
      <ArrowLeft className="size-4" aria-hidden />
      {u.backToList}
    </Link>
  );
}

function MemberNotFound() {
  return (
    <div className="flex flex-col gap-4">
      <BackToUsers />
      <div className="rounded-xl bg-surface shadow-soft">
        <EmptyState mood="lost" title={u.notFoundTitle} description={u.notFoundBody} />
      </div>
    </div>
  );
}

export function UserDetailSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-5 w-28 rounded-md" />
      <Skeleton className="h-24 rounded-xl" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
