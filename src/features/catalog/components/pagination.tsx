import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getPageItems } from "../utils/pagination";

interface PaginationProps {
  page: number;
  pageCount: number;
  /** URL for a page number (built on the server) */
  hrefFor: (page: number) => string;
}

const item =
  "grid h-11 min-w-11 place-items-center rounded-full px-3 font-display text-body-sm font-extrabold tabular-nums transition-colors";

/** Link-based pagination: crawlable, works without JS, keeps every filter in the URL. */
export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null;
  const items = getPageItems(page, pageCount);

  return (
    <nav aria-label={t.catalog.pagination} className="flex flex-col items-center gap-3">
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>
          <StepLink href={page > 1 ? hrefFor(page - 1) : null} label={t.catalog.previousPage}>
            <ChevronLeft className="size-5" strokeWidth={2.6} aria-hidden />
          </StepLink>
        </li>
        {items.map((it) =>
          typeof it === "number" ? (
            <li key={it}>
              <Link
                href={hrefFor(it)}
                aria-label={t.catalog.goToPage(it)}
                aria-current={it === page ? "page" : undefined}
                className={cn(
                  item,
                  it === page ? "bg-primary text-on-primary shadow-pop" : "bg-surface text-fg-strong shadow-soft hover:bg-sakura-100",
                )}
              >
                {it}
              </Link>
            </li>
          ) : (
            <li key={it} aria-hidden className="grid h-11 w-6 place-items-center text-fg-subtle">
              …
            </li>
          ),
        )}
        <li>
          <StepLink href={page < pageCount ? hrefFor(page + 1) : null} label={t.catalog.nextPage}>
            <ChevronRight className="size-5" strokeWidth={2.6} aria-hidden />
          </StepLink>
        </li>
      </ul>
      <p className="text-caption text-fg-muted">{t.catalog.pageStatus(page, pageCount)}</p>
    </nav>
  );
}

function StepLink({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  if (!href)
    return (
      <span aria-disabled="true" className={cn(item, "text-ink-300")}>
        <span className="sr-only">{label}</span>
        {children}
      </span>
    );
  return (
    <Link href={href} aria-label={label} className={cn(item, "bg-surface text-fg-strong shadow-soft hover:bg-sakura-100")}>
      {children}
    </Link>
  );
}
