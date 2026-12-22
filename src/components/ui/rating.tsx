import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface RatingProps {
  value: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
}

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

export function Rating({ value, count, size = "sm", className }: RatingProps) {
  const label = t.product.ratingLabel(value.toFixed(1), count);
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const star = size === "sm" ? "size-3.5" : "size-[18px]";

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span className="sr-only">{label}</span>
      <span className="relative inline-flex" aria-hidden>
        <span className="flex">
          {Array.from({ length: 5 }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" className={cn(star, "fill-mochi-300")}>
              <path d={STAR} />
            </svg>
          ))}
        </span>
        <span className="absolute inset-0 flex overflow-hidden" style={{ width: `${pct}%` }}>
          {Array.from({ length: 5 }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" className={cn(star, "shrink-0 fill-yuzu-400")}>
              <path d={STAR} />
            </svg>
          ))}
        </span>
      </span>
      <span aria-hidden className="text-body-sm font-semibold text-fg-muted tabular-nums">
        {value.toFixed(1)}
        {count != null && <span className="font-normal"> ({count})</span>}
      </span>
    </div>
  );
}
