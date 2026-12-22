import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full font-display font-extrabold uppercase",
  {
    variants: {
      tone: {
        sakura: "bg-sakura-100 text-sakura-800",
        matcha: "bg-matcha-100 text-matcha-800",
        yuzu: "bg-yuzu-200 text-yuzu-900",
        fuji: "bg-fuji-100 text-fuji-800",
        sora: "bg-sora-100 text-sora-800",
        neutral: "bg-surface-sunken text-fg",
        ink: "bg-ink-800 text-white",
      },
      size: {
        sm: "h-6 px-2.5 text-[0.75rem] tracking-[0.04em]",
        md: "h-7 px-3 text-caption",
      },
      /** Sticker style: outlined and slightly tilted, used on product media */
      sticker: {
        true: "border-2 border-ink-800 shadow-[0_2px_0_var(--color-ink-800)]",
      },
    },
    defaultVariants: { tone: "sakura", size: "md" },
  },
);

export interface BadgeProps extends React.ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, size, sticker, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, size, sticker }), className)} {...props} />;
}
