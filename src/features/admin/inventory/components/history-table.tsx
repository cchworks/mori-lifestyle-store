import { X } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { buildAdminHref, Pagination } from "../../table/pagination";
import { pageCount } from "../../table/params";
import { SearchBar } from "../../table/search-bar";
import { listAdjustments } from "../queries";
import { INVENTORY_REASONS, type HistoryParams, type InventoryReason } from "../schemas";
import type { AdjustmentRow } from "../types";

const i = t.admin.inventory;
const h = i.historyTable;

const reasonTone: Record<InventoryReason, "matcha" | "sakura" | "sora" | "neutral" | "fuji" | "yuzu"> = {
  restock: "matcha",
  damaged: "sakura",
  manual_correction: "sora",
  order_placed: "neutral",
  order_cancelled: "fuji",
  order_refunded: "yuzu",
};

function Delta({ value }: { value: number }) {
  return (
    <span className={cn("font-display font-extrabold tabular-nums whitespace-nowrap", value > 0 ? "text-success" : "text-danger")}>
      {value > 0 ? `+${value}` : `−${Math.abs(value)}`}
    </span>
  );
}

const who = (r: AdjustmentRow) => r.by || (r.orderNumber ? h.system : "—");
const label = (r: AdjustmentRow) => (r.variantName && r.variantName !== r.productName ? `${r.productName}・${r.variantName}` : r.productName);

/** Per-request — render inside <Suspense>. Newest first. */
export async function HistoryTable({ params }: { params: HistoryParams }) {
  const { rows, total, variantSku } = await listAdjustments(params);
  const totalPages = pageCount(total);
  const filtered = params.q !== "" || params.reason !== "" || params.variant !== "";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-xl bg-surface p-4 shadow-soft sm:p-5">
        {params.variant && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sora">{h.filteredBy(variantSku ?? "—")}</Badge>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/inventory/history">
                <X aria-hidden />
                {h.showAll}
              </Link>
            </Button>
          </div>
        )}
        <SearchBar
          action="/admin/inventory/history"
          q={params.q}
          placeholder={h.searchPlaceholder}
          filters={[
            {
              name: "reason",
              label: h.filterReason,
              value: params.reason,
              options: [{ value: "", label: t.admin.table.all }, ...INVENTORY_REASONS.map((r) => ({ value: r, label: i.reasons[r] }))],
            },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface shadow-soft">
          <EmptyState mood={filtered ? "confused" : "sleepy"} title={filtered ? h.emptyFiltered : h.empty} />
        </div>
      ) : (
        <>
          <div className="relative hidden overflow-x-auto rounded-xl bg-surface shadow-soft lg:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{i.tabHistory}</caption>
              <thead className="border-b-2 border-line text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">{h.columns.time}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{h.columns.product}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{h.columns.reason}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{h.columns.delta}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{h.columns.note}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{h.columns.by}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line align-middle">
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="max-w-72 truncate font-bold text-fg-strong">{label(r)}</p>
                      <p className="font-mono text-caption text-fg-muted">{r.sku}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={reasonTone[r.reason]} size="sm">
                        {i.reasons[r.reason]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Delta value={r.delta} />
                    </td>
                    <td className="max-w-64 px-4 py-3 text-fg-muted">
                      <span className="line-clamp-2">{r.orderNumber ?? (r.note || "—")}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted">{who(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-bold text-fg-strong">{label(r)}</p>
                    <p className="font-mono text-caption text-fg-muted">{r.sku}</p>
                  </div>
                  <Delta value={r.delta} />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted">
                  <Badge tone={reasonTone[r.reason]} size="sm">
                    {i.reasons[r.reason]}
                  </Badge>
                  <span className="tabular-nums">{formatDateTime(r.createdAt)}</span>
                  <span>{who(r)}</span>
                </div>
                {(r.orderNumber || r.note) && <p className="text-body-sm text-fg-muted">{r.orderNumber ?? r.note}</p>}
              </li>
            ))}
          </ul>

          <Pagination
            page={params.page}
            totalPages={totalPages}
            total={total}
            hrefFor={(page) => buildAdminHref("/admin/inventory/history", { q: params.q, reason: params.reason, variant: params.variant, page })}
          />
        </>
      )}
    </div>
  );
}
