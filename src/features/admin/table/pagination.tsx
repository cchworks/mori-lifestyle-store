import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  /** Builds the URL of a page, keeping the other params */
  hrefFor: (page: number) => string;
}

export function Pagination({ page, totalPages, total, hrefFor }: PaginationProps) {
  const link = "inline-flex h-10 items-center gap-1 rounded-full px-4 text-body-sm font-bold whitespace-nowrap";
  return (
    <nav aria-label={t.admin.table.pagination} className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-body-sm text-fg-muted tabular-nums">
        {t.admin.table.resultCount(total)}・{t.admin.table.pageOf(Math.min(page, totalPages), totalPages)}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} rel="prev" className={cn(link, "bg-surface shadow-soft hover:bg-sakura-50")}>
            <ChevronLeft className="size-4" aria-hidden />
            {t.admin.table.prev}
          </Link>
        ) : (
          <span aria-disabled className={cn(link, "text-fg-subtle")}>
            <ChevronLeft className="size-4" aria-hidden />
            {t.admin.table.prev}
          </span>
        )}
        {page < totalPages ? (
          <Link href={hrefFor(page + 1)} rel="next" className={cn(link, "bg-surface shadow-soft hover:bg-sakura-50")}>
            {t.admin.table.next}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        ) : (
          <span aria-disabled className={cn(link, "text-fg-subtle")}>
            {t.admin.table.next}
            <ChevronRight className="size-4" aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}

/** `/admin/products?q=…&page=2` — drops empty params. */
export function buildAdminHref(path: string, params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || (key === "page" && value === 1)) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
