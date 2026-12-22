import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  /** Omit for the current page (last crumb) */
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: readonly Crumb[]; className?: string }) {
  return (
    <nav aria-label={t.nav.breadcrumb} className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-body-sm">
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-300" strokeWidth={2.4} />}
            {c.href ? (
              <Link href={c.href} className="whitespace-nowrap text-fg-muted hover:text-primary">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate font-bold text-fg-strong">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
