import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge } from "@/features/orders";
import { formatDateTime, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { buildAdminHref, Pagination } from "../../table/pagination";
import { pageCount } from "../../table/params";
import { SearchBar } from "../../table/search-bar";
import { listAdminOrders } from "../queries";
import { ORDER_STATUSES, type OrderListParams } from "../schemas";
import type { AdminOrderRow } from "../types";

const o = t.admin.orders;

const detailHref = (r: AdminOrderRow) => `/admin/orders/${r.orderNumber}`;

function Customer({ row }: { row: AdminOrderRow }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-bold text-fg-strong">{row.recipient ?? row.customerName ?? "—"}</p>
      {row.email && <p className="truncate text-caption text-fg-muted">{row.email}</p>}
    </div>
  );
}

/** Per-request — render inside <Suspense>. Newest first. */
export async function OrderTable({ params }: { params: OrderListParams }) {
  const { rows, total } = await listAdminOrders(params);
  const totalPages = pageCount(total);
  const filtered = params.q !== "" || params.status !== "";

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl bg-surface p-4 shadow-soft sm:p-5">
        <SearchBar
          action="/admin/orders"
          q={params.q}
          placeholder={o.searchPlaceholder}
          filters={[
            {
              name: "status",
              label: o.filterStatus,
              value: params.status,
              options: [
                { value: "", label: t.admin.table.all },
                { value: "to_ship", label: o.toShip },
                ...ORDER_STATUSES.map((s) => ({ value: s, label: t.orders.status[s] })),
              ],
            },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface shadow-soft">
          <EmptyState mood={filtered ? "confused" : "sleepy"} title={filtered ? o.emptyTitle : o.emptyAll} description={filtered ? o.emptyBody : undefined} />
        </div>
      ) : (
        <>
          <div className="relative hidden overflow-x-auto rounded-xl bg-surface shadow-soft lg:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{o.title}</caption>
              <thead className="border-b-2 border-line text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">{o.columns.order}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{o.columns.customer}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{o.columns.items}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{o.columns.total}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{o.columns.status}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{o.columns.placedAt}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">
                    <span className="sr-only">{o.columns.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line align-middle hover:bg-surface-muted">
                    <td className="px-4 py-3">
                      <Link href={detailHref(r)} className="font-display font-bold whitespace-nowrap text-fg-strong tabular-nums hover:text-primary">
                        {r.orderNumber}
                      </Link>
                    </td>
                    <td className="max-w-64 px-4 py-3">
                      <Customer row={r} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap text-fg-muted tabular-nums">{o.itemCount(r.itemCount)}</td>
                    <td className="px-4 py-3 text-right font-bold whitespace-nowrap tabular-nums">{formatPrice(r.total)}</td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={detailHref(r)}
                        className="inline-flex h-9 items-center gap-1 rounded-full px-3 font-bold whitespace-nowrap text-primary hover:bg-sakura-50"
                      >
                        {o.view}
                        <span className="sr-only">（{r.orderNumber}）</span>
                        <ChevronRight className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((r) => (
              <li key={r.id} className="relative flex flex-col gap-3 rounded-xl bg-surface p-4 shadow-soft has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-focus">
                <div className="flex items-start justify-between gap-3">
                  <Link href={detailHref(r)} className="font-display font-bold text-fg-strong tabular-nums outline-none after:absolute after:inset-0 after:rounded-xl">
                    {r.orderNumber}
                  </Link>
                  <OrderStatusBadge status={r.status} />
                </div>
                <Customer row={r} />
                <div className="flex items-center justify-between gap-3 text-body-sm tabular-nums">
                  <span className="text-fg-muted">
                    {formatDateTime(r.createdAt)}・{o.itemCount(r.itemCount)}
                  </span>
                  <span className="font-bold whitespace-nowrap">{formatPrice(r.total)}</span>
                </div>
              </li>
            ))}
          </ul>

          <Pagination
            page={params.page}
            totalPages={totalPages}
            total={total}
            hrefFor={(page) => buildAdminHref("/admin/orders", { q: params.q, status: params.status, page })}
          />
        </>
      )}
    </div>
  );
}
