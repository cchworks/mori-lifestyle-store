import { CategoryIcon } from "@/components/illustrations/category-icons";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { tintBg } from "@/features/catalog/components/product-media";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { buildAdminHref, Pagination } from "../../table/pagination";
import { ADMIN_PAGE_SIZE, pageCount } from "../../table/params";
import { SearchBar } from "../../table/search-bar";
import { listAdminCategories } from "../queries";
import type { CategoryListParams } from "../schemas";
import type { AdminCategory } from "../types";
import { CategoryRowActions } from "./category-row-actions";

const c = t.admin.categories;

function StatusBadge({ active }: { active: boolean }) {
  return (
    <Badge tone={active ? "matcha" : "neutral"} size="sm">
      {active ? c.statusActive : c.statusInactive}
    </Badge>
  );
}

function Swatch({ category }: { category: AdminCategory }) {
  return (
    <span className={cn("grid size-12 shrink-0 place-items-center rounded-md", tintBg[category.tint])} aria-hidden>
      <CategoryIcon name={category.icon} className="size-9" />
    </span>
  );
}

/** Per-request — render inside <Suspense>. Table on lg+, cards below. */
export async function CategoryTable({ params }: { params: CategoryListParams }) {
  const { rows, total } = await listAdminCategories(params);
  const totalPages = pageCount(total);
  const filtered = params.q !== "" || params.status !== "";
  const canMove = !filtered;
  const offset = (params.page - 1) * ADMIN_PAGE_SIZE;
  const position = (i: number) => ({ isFirst: offset + i === 0, isLast: offset + i === total - 1 });

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl bg-surface p-4 shadow-soft sm:p-5">
        <SearchBar
          action="/admin/categories"
          q={params.q}
          placeholder={c.searchPlaceholder}
          filters={[
            {
              name: "status",
              label: c.filterStatus,
              value: params.status,
              options: [
                { value: "", label: t.admin.table.all },
                { value: "active", label: c.statusActive },
                { value: "inactive", label: c.statusInactive },
              ],
            },
          ]}
        />
        {filtered && <p className="mt-3 text-caption text-fg-muted">{c.reorderHint}</p>}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface shadow-soft">
          <EmptyState mood={filtered ? "confused" : "sleepy"} title={filtered ? c.emptyTitle : c.emptyAll} description={filtered ? c.emptyBody : undefined} />
        </div>
      ) : (
        <>
          <div className="relative hidden overflow-x-auto rounded-xl bg-surface shadow-soft lg:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{c.title}</caption>
              <thead className="border-b-2 border-line text-fg-muted">
                <tr>
                  <th scope="col" className="w-16 px-4 py-3 text-center font-bold">{c.columns.order}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.category}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">{c.columns.products}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.status}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.updated}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">
                    <span className="sr-only">{t.admin.table.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id} className="border-t border-line align-middle hover:bg-surface-muted">
                    <td className="px-4 py-3 text-center font-bold text-fg-muted tabular-nums">{offset + i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Swatch category={r} />
                        <div className="min-w-0">
                          <p className="font-bold text-fg-strong">
                            {r.name}
                            {r.nameJp && (
                              <span lang="ja" aria-hidden className="ml-2 text-caption font-normal text-fg-subtle">
                                {r.nameJp}
                              </span>
                            )}
                          </p>
                          <p className="truncate text-caption text-fg-muted">/categories/{r.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">{r.productCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge active={r.isActive} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">{formatDateTime(r.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <CategoryRowActions category={r} canMove={canMove} {...position(i)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((r, i) => (
              <li key={r.id} className="flex flex-col gap-3 rounded-xl bg-surface p-4 shadow-soft">
                <div className="flex items-start gap-3">
                  <Swatch category={r} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-fg-strong">{r.name}</p>
                    <p className="truncate text-caption text-fg-muted">
                      /categories/{r.slug}・{c.productCount(r.productCount)}
                    </p>
                  </div>
                  <StatusBadge active={r.isActive} />
                </div>
                <CategoryRowActions category={r} canMove={canMove} {...position(i)} />
              </li>
            ))}
          </ul>

          <Pagination page={params.page} totalPages={totalPages} total={total} hrefFor={(page) => buildAdminHref("/admin/categories", { q: params.q, status: params.status, page })} />
        </>
      )}
    </div>
  );
}
