import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

/**
 * "Mochi press" buttons: a solid offset shadow makes them feel like a soft
 * sticker you can push. Hover lifts 1px, press sinks 3px. Pure CSS (no JS),
 * so the interaction is instant and never blocks the click.
 */
export const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full",
    "font-display font-bold tracking-[0.01em] outline-offset-4",
    "transition-[translate,box-shadow,background-color,color] duration-150 ease-soft",
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary: [
          "bg-primary text-on-primary shadow-[0_4px_0_var(--color-sakura-900)]",
          "hover:-translate-y-px hover:bg-primary-hover hover:shadow-[0_5px_0_var(--color-sakura-900)]",
          "active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-sakura-900)]",
        ],
        secondary: [
          "border-2 border-ink-800 bg-surface text-fg-strong shadow-sticker",
          "hover:-translate-y-px hover:bg-yuzu-100 hover:shadow-[0_4px_0_var(--color-ink-800)]",
          "active:translate-y-[2px] active:shadow-[0_1px_0_var(--color-ink-800)]",
        ],
        soft: "bg-primary-soft text-sakura-800 hover:bg-sakura-200 active:scale-[0.97]",
        ghost: "text-fg hover:bg-surface-sunken active:scale-[0.97]",
        danger: [
          "bg-danger text-white shadow-[0_4px_0_var(--color-ink-800)]",
          "hover:-translate-y-px active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-ink-800)]",
        ],
        link: "h-auto! rounded-sm px-0! font-sans font-bold text-primary underline decoration-sakura-300 decoration-wavy decoration-2 underline-offset-4 hover:decoration-primary",
      },
      size: {
        sm: "h-9 px-4 text-body-sm [&_svg]:size-4",
        md: "h-11 px-6 text-body [&_svg]:size-[18px]",
        lg: "h-14 px-8 text-body-lg [&_svg]:size-5",
        icon: "size-11 [&_svg]:size-5",
        "icon-sm": "size-9 [&_svg]:size-[18px]",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. <Link>) with button styles */
  asChild?: boolean;
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Spinner className="absolute" />}
          <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
        </>
      )}
    </Comp>
  );
}

interface IconButtonProps extends Omit<ButtonProps, "size" | "asChild"> {
  /** Required: icon-only buttons must have an accessible name */
  label: string;
  size?: "icon" | "icon-sm";
}

export function IconButton({ label, size = "icon", variant = "ghost", children, ...props }: IconButtonProps) {
  return (
    <Button aria-label={label} title={label} size={size} variant={variant} {...props}>
      {children}
    </Button>
  );
}
