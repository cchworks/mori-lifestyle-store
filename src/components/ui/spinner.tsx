import { Moko } from "@/components/illustrations/moko";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Inline spinner for buttons and small areas. */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span role={label ? "status" : undefined} className={cn("inline-flex", className)}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-[1.1em] animate-spin">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={3.5} />
        <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" />
      </svg>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

/** Page / section loader: Moko hopping with three bouncing dots. */
export function MokoLoader({ label = t.common.loading, className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn("flex flex-col items-center gap-3 py-10", className)}>
      <Moko mood="happy" className="w-20 motion-safe:animate-bounce" />
      <div className="flex gap-1.5" aria-hidden>
        {["bg-sakura-300", "bg-matcha-300", "bg-sora-300"].map((c, i) => (
          <span
            key={c}
            className={cn("size-2 rounded-full motion-safe:animate-pulse", c)}
            style={{ animationDelay: `${i * 180}ms` }}
          />
        ))}
      </div>
      <span className="font-display text-body-sm font-bold text-fg-muted">{label}</span>
    </div>
  );
}
