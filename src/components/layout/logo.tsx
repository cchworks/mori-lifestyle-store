import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Wordmark: rounded "MORI" where the O is a tiny Moko face with a leaf. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label={t.brand.homeLabel}
      className={cn("group inline-flex items-center gap-2 rounded-md", className)}
    >
      <span className="flex items-baseline font-display text-[1.75rem] leading-none font-extrabold tracking-[-0.02em] text-fg-strong">
        M
        <svg viewBox="0 0 34 38" aria-hidden className="mx-px h-[1.15em] w-[0.98em] self-end transition-transform duration-300 ease-bounce group-hover:-rotate-12">
          <g className="stroke-ink-900" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 10 C17 7 18 5 19 3" className="fill-none" />
            <path d="M19 4 C19 0 23 -1 28 0 C27 4 24 6 19 4 Z" className="fill-matcha-400" strokeWidth={2.6} />
            <ellipse cx="17" cy="23" rx="13.5" ry="12.5" className="fill-sakura-200" />
          </g>
          <circle cx="12.5" cy="22" r="1.8" className="fill-ink-900" />
          <circle cx="21.5" cy="22" r="1.8" className="fill-ink-900" />
          <path d="M15 26.5 Q17 28.5 19 26.5" className="fill-none stroke-ink-900" strokeWidth={1.8} strokeLinecap="round" />
        </svg>
        RI
      </span>
      {!compact && (
        <span aria-hidden className="hidden text-caption leading-tight font-bold tracking-[0.2em] text-fg-muted xl:block">
          {t.brand.logoSubtitle[0]}
          <br />
          {t.brand.logoSubtitle[1]}
        </span>
      )}
    </Link>
  );
}
