import { History } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ProductStatusBadge } from "../../products/components/product-status-badge";
import { PRODUCT_STATUSES } from "../../products/schemas";
import { buildAdminHref, Pagination } from "../../table/pagination";
import { pageCount } from "../../table/params";
import { SearchBar } from "../../table/search-bar";
import { listInventory } from "../queries";
import { LOW_STOCK, type InventoryListParams } from "../schemas";
import type { InventoryRow } from "../types";
import { AdjustStockButton } from "./adjust-stock-dialog";

const i = t.admin.inventory;

const variantLabel = (r: InventoryRow) => (r.variantCount > 1 ? `${r.productName}・${r.variantName}` : r.productName);

function StockCell({ row }: { row: InventoryRow }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={cn("font-display text-body-lg font-extrabold tabular-nums", row.stock === 0 ? "text-danger" : "text-fg-strong")}>{row.stock}</span>
      {row.stock === 0 ? (
        <Badge tone="sakura" size="sm">{i.stockOut}</Badge>
      ) : row.stock <= LOW_STOCK ? (
        <Badge tone="yuzu" size="sm">{i.stockLow}</Badge>
      ) : null}
    </span>
  );
}

function Actions({ row }: { row: InventoryRow }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <AdjustStockButton variantId={row.variantId} sku={row.sku} label={variantLabel(row)} stock={row.stock} />
      <Button asChild variant="ghost" size="sm">
        <Link href={buildAdminHref("/admin/inventory/history", { variant: row.variantId })}>
          <History aria-hidden />
          {i.history}
          <span className="sr-only">（{row.sku}）</span>
        </Link>
      </Button>
    </div>
  );
}

/** Per-request — render inside <Suspense>. Lowest stock first. */
export async function InventoryTable({ params }: { params: InventoryListParams }) {
  const { rows, total } = await listInventory(params);
  const totalPages = pageCount(total);
  const filtered = params.q !== "" || params.level !== "" || params.status !== "";

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl bg-surface p-4 shadow-soft sm:p-5">
        <SearchBar
          action="/admin/inventory"
          q={params.q}
          placeholder={i.searchPlaceholder}
          filters={[
            {
              name: "level",
              label: i.filterLevel,
              value: params.level,
              options: (["", "low", "out"] as const).map((value) => ({ value, label: i.levels[value] })),
            },
            {
              name: "status",
              label: i.filterStatus,
              value: params.status,
              options: [{ value: "", label: t.admin.table.all }, ...PRODUCT_STATUSES.map((s) => ({ value: s, label: t.admin.products.status[s] }))],
            },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface shadow-soft">
          <EmptyState mood={filtered ? "confused" : "sleepy"} title={filtered ? i.emptyTitle : i.emptyAll} description={filtered ? i.emptyBody : undefined} />
        </div>
      ) : (
        <>
          <div className="relative hidden overflow-x-auto rounded-xl bg-surface shadow-soft lg:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{i.title}</caption>
              <thead className="border-b-2 border-line text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">{i.columns.product}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{i.columns.sku}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{i.columns.stock}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{i.columns.status}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">
                    <span className="sr-only">{i.columns.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.variantId} className="border-t border-line align-middle hover:bg-surface-muted">
                    <td className="px-4 py-3">
                      <Link href={`/admin/products/${r.productId}`} className="block max-w-80 truncate font-bold text-fg-strong hover:text-primary">
                        {r.productName}
                      </Link>
                      {r.variantCount > 1 && <p className="truncate text-caption text-fg-muted">{r.variantName}</p>}
                    </td>
                    <td className="px-4 py-3 font-mono text-caption whitespace-nowrap text-fg-muted">{r.sku}</td>
                    <td className="px-4 py-3">
                      <StockCell row={r} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ProductStatusBadge status={r.productStatus} />
                        {!r.isActive && <Badge tone="neutral" size="sm">{i.variantInactive}</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Actions row={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((r) => (
              <li key={r.variantId} className="flex flex-col gap-3 rounded-xl bg-surface p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/admin/products/${r.productId}`} className="line-clamp-2 font-bold text-fg-strong">
                      {variantLabel(r)}
                    </Link>
                    <p className="truncate font-mono text-caption text-fg-muted">{r.sku}</p>
                  </div>
                  <StockCell row={r} />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ProductStatusBadge status={r.productStatus} />
                  {!r.isActive && <Badge tone="neutral" size="sm">{i.variantInactive}</Badge>}
                </div>
                <Actions row={r} />
              </li>
            ))}
          </ul>

          <Pagination
            page={params.page}
            totalPages={totalPages}
            total={total}
            hrefFor={(page) => buildAdminHref("/admin/inventory", { q: params.q, level: params.level, status: params.status, page })}
          />
        </>
      )}
    </div>
  );
}
