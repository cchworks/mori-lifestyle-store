import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface PriceProps {
  amount: number;
  compareAt?: number | null;
  /** Shows 「起」 after the amount — lowest price of several variants */
  from?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "text-body-sm",
  md: "text-body",
  lg: "text-h2",
};

export function Price({ amount, compareAt, from, size = "md", className }: PriceProps) {
  const onSale = compareAt != null && compareAt > amount;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      <span className={cn("font-display font-extrabold", sizes[size], onSale ? "text-primary" : "text-fg-strong")}>
        {onSale && <span className="sr-only">{t.product.salePrice} </span>}
        {formatPrice(amount)}
        {from && <span className="ml-1 text-body-sm font-bold text-fg-muted">{t.product.priceFrom}</span>}
      </span>
      {onSale && (
        <s className="text-body-sm text-fg-subtle">
          <span className="sr-only">{t.product.originalPrice} </span>
          {formatPrice(compareAt)}
        </s>
      )}
    </p>
  );
}
