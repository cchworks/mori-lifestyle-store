import { ImageOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { buildAdminHref, Pagination } from "../../table/pagination";
import { pageCount } from "../../table/params";
import { SearchBar } from "../../table/search-bar";
import { listAdminProducts, listCategoryOptions } from "../queries";
import { PRODUCT_STATUSES, type ProductListParams } from "../schemas";
import type { AdminProductRow } from "../types";
import { ProductRowActions } from "./product-row-actions";
import { ProductStatusBadge } from "./product-status-badge";

const p = t.admin.products;

const priceLabel = (r: AdminProductRow) =>
  r.priceMin == null ? "—" : r.priceMin === r.priceMax ? formatPrice(r.priceMin) : `${formatPrice(r.priceMin)} – ${formatPrice(r.priceMax ?? r.priceMin)}`;

/** Per-request — render inside <Suspense>. Table on md+, cards on phones. */
export async function ProductTable({ params }: { params: ProductListParams }) {
  const [{ rows, total }, categories] = await Promise.all([listAdminProducts(params), listCategoryOptions()]);
  const totalPages = pageCount(total);
  const filtered = params.q !== "" || params.status !== "" || params.category !== "";

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl bg-surface p-4 shadow-soft sm:p-5">
        <SearchBar
          action="/admin/products"
          q={params.q}
          placeholder={p.searchPlaceholder}
          filters={[
            {
              name: "status",
              label: p.filterStatus,
              value: params.status,
              options: [{ value: "", label: t.admin.table.all }, ...PRODUCT_STATUSES.map((s) => ({ value: s, label: p.status[s] }))],
            },
            {
              name: "category",
              label: p.filterCategory,
              value: params.category,
              options: [{ value: "", label: p.allCategories }, ...categories.map((c) => ({ value: c.id, label: c.name }))],
            },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface shadow-soft">
          <EmptyState
            mood={filtered ? "confused" : "sleepy"}
            title={filtered ? p.emptyTitle : p.emptyAll}
            description={filtered ? p.emptyBody : undefined}
            action={
              <Button asChild>
                <Link href={filtered ? "/admin/products" : "/admin/products/new"}>{filtered ? t.admin.table.clearSearch : p.new}</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* lg and up: table (relative: keeps the sr-only header inside the scroll box) */}
          <div className="relative hidden overflow-x-auto rounded-xl bg-surface shadow-soft lg:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{p.title}</caption>
              <thead className="border-b-2 border-line text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">{p.columns.product}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{p.columns.category}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{p.columns.price}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{p.columns.stock}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{p.columns.status}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{p.columns.updated}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">
                    <span className="sr-only">{t.admin.table.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line align-middle hover:bg-surface-muted">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Thumb row={r} />
                        <div className="min-w-0">
                          <Link href={`/admin/products/${r.id}`} className="block max-w-72 truncate font-bold text-fg-strong hover:text-primary">
                            {r.name}
                          </Link>
                          <p className="truncate text-caption text-fg-muted">
                            {r.slug}・{p.variants(r.variantCount)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted">{r.categoryName}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{priceLabel(r)}</td>
                    <td className={cn("px-4 py-3 text-right font-bold tabular-nums", r.totalStock === 0 ? "text-danger" : "text-fg")}>{r.totalStock}</td>
                    <td className="px-4 py-3">
                      <ProductStatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">{formatDateTime(r.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <ProductRowActions product={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* phones and tablets: cards */}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 rounded-xl bg-surface p-4 shadow-soft">
                <div className="flex items-start gap-3">
                  <Thumb row={r} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${r.id}`} className="line-clamp-2 font-bold text-fg-strong">
                      {r.name}
                    </Link>
                    <p className="truncate text-caption text-fg-muted">{r.categoryName}・{p.variants(r.variantCount)}</p>
                  </div>
                  <ProductStatusBadge status={r.status} />
                </div>
                <div className="flex items-center justify-between gap-3 text-body-sm">
                  <span className="tabular-nums">{priceLabel(r)}</span>
                  <span className={cn("font-bold whitespace-nowrap tabular-nums", r.totalStock === 0 ? "text-danger" : "text-fg")}>
                    {p.columns.stock} {r.totalStock}
                  </span>
                </div>
                <ProductRowActions product={r} />
              </li>
            ))}
          </ul>
        </>
      )}

      <Pagination
        page={params.page}
        totalPages={totalPages}
        total={total}
        hrefFor={(page) => buildAdminHref("/admin/products", { q: params.q, status: params.status, category: params.category, page })}
      />
    </div>
  );
}

function Thumb({ row }: { row: AdminProductRow }) {
  return (
    <div className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-sunken text-fg-subtle">
      {row.cover ? (
        <Image src={row.cover.url} alt="" fill sizes="48px" className="object-cover" />
      ) : (
        <>
          <ImageOff className="size-5" aria-hidden />
          <span className="sr-only">{p.noImage}</span>
        </>
      )}
    </div>
  );
}
