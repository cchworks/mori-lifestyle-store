import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate, formatDateTime, formatMobile, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { buildAdminHref, Pagination } from "../../table/pagination";
import { pageCount } from "../../table/params";
import { SearchBar } from "../../table/search-bar";
import { listAdminMembers } from "../queries";
import { USER_ROLES, type UserListParams } from "../schemas";
import type { AdminMember } from "../types";

const u = t.admin.users;

export function RoleBadge({ role }: { role: AdminMember["role"] }) {
  return (
    <Badge tone={role === "admin" ? "fuji" : "neutral"} size="sm" className="whitespace-nowrap">
      {u.roles[role]}
    </Badge>
  );
}

function Member({ m, self }: { m: AdminMember; self: boolean }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 font-bold text-fg-strong">
        <span className="truncate">{m.displayName}</span>
        {self && <span className="shrink-0 text-caption font-bold text-fg-muted">（{u.you}）</span>}
      </p>
      <p className="truncate text-caption text-fg-muted">{m.email ?? "—"}</p>
      {!m.emailConfirmed && <p className="text-caption font-bold text-danger">{u.unconfirmed}</p>}
    </div>
  );
}

/** Per-request — render inside <Suspense>. Newest members first. */
export async function UserTable({ params }: { params: UserListParams }) {
  const { rows, total, selfId } = await listAdminMembers(params);
  const totalPages = pageCount(total);
  const filtered = params.q !== "" || params.role !== "";
  const href = (m: AdminMember) => `/admin/users/${m.id}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl bg-surface p-4 shadow-soft sm:p-5">
        <SearchBar
          action="/admin/users"
          q={params.q}
          placeholder={u.searchPlaceholder}
          filters={[
            {
              name: "role",
              label: u.filterRole,
              value: params.role,
              options: [{ value: "", label: t.admin.table.all }, ...USER_ROLES.map((r) => ({ value: r, label: u.roles[r] }))],
            },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface shadow-soft">
          <EmptyState mood={filtered ? "confused" : "sleepy"} title={filtered ? u.emptyTitle : u.emptyAll} description={filtered ? u.emptyBody : undefined} />
        </div>
      ) : (
        <>
          <div className="relative hidden overflow-x-auto rounded-xl bg-surface shadow-soft lg:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{u.title}</caption>
              <thead className="border-b-2 border-line text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">{u.columns.member}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{u.columns.role}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{u.columns.orders}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{u.columns.spent}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{u.columns.joined}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{u.columns.lastSignIn}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">
                    <span className="sr-only">{u.columns.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id} className="border-t border-line align-middle hover:bg-surface-muted">
                    <td className="max-w-72 px-4 py-3">
                      <Member m={m} self={m.id === selfId} />
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={m.role} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{u.orderCount(m.orderCount)}</td>
                    <td className="px-4 py-3 text-right font-bold whitespace-nowrap tabular-nums">{formatPrice(m.totalSpent)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">{formatDate(m.createdAt)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">{m.lastSignInAt ? formatDateTime(m.lastSignInAt) : u.never}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={href(m)} className="inline-flex h-9 items-center gap-1 rounded-full px-3 font-bold whitespace-nowrap text-primary hover:bg-sakura-50">
                        {u.view}
                        <span className="sr-only">（{m.displayName}）</span>
                        <ChevronRight className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((m) => (
              <li key={m.id} className="relative flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-soft has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-focus">
                <div className="flex items-start justify-between gap-3">
                  <Link href={href(m)} className="min-w-0 outline-none after:absolute after:inset-0 after:rounded-xl">
                    <Member m={m} self={m.id === selfId} />
                  </Link>
                  <RoleBadge role={m.role} />
                </div>
                {m.phone && <p className="text-caption text-fg-muted tabular-nums">{formatMobile(m.phone)}</p>}
                <div className="flex items-center justify-between gap-3 text-body-sm tabular-nums">
                  <span className="text-fg-muted">
                    {formatDate(m.createdAt)}・{u.orderCount(m.orderCount)}
                  </span>
                  <span className="font-bold whitespace-nowrap">{formatPrice(m.totalSpent)}</span>
                </div>
              </li>
            ))}
          </ul>

          <Pagination
            page={params.page}
            totalPages={totalPages}
            total={total}
            hrefFor={(page) => buildAdminHref("/admin/users", { q: params.q, role: params.role, page })}
          />
        </>
      )}
    </div>
  );
}
