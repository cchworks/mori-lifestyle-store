import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Squiggle } from "@/components/illustrations/decorations";
import { cn } from "@/lib/utils";

export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[1240px] px-4 sm:px-5", className)} {...props} />;
}

/** Word(s) in a heading underlined with a hand-drawn squiggle. */
export function Highlight({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="relative z-10">{children}</span>
      <Squiggle className={cn("absolute -bottom-1.5 left-0 z-0", className)} />
    </span>
  );
}

const eyebrowTone = {
  sakura: "bg-sakura-100 text-sakura-800",
  matcha: "bg-matcha-100 text-matcha-800",
  sora: "bg-sora-100 text-sora-800",
  yuzu: "bg-yuzu-200 text-yuzu-900",
  fuji: "bg-fuji-100 text-fuji-800",
} as const;

interface SectionHeadingProps {
  id?: string;
  /** 裝飾用日文 + 中文小標，例如「おすすめ · 店長推薦」 */
  eyebrow: { jp: string; label: string; tone?: keyof typeof eyebrowTone };
  title: React.ReactNode;
  description?: string;
  action?: { label: string; href: string };
  align?: "left" | "center";
  /** Page titles use h1; homepage sections keep the default h2 */
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  action,
  align = "left",
  as: Heading = "h2",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "items-center text-center sm:flex-col sm:items-center",
        className,
      )}
    >
      <div className={cn("flex max-w-2xl flex-col gap-3", align === "center" && "items-center")}>
        <p
          className={cn(
            "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 font-display text-caption font-extrabold tracking-[0.08em] uppercase",
            eyebrowTone[eyebrow.tone ?? "sakura"],
          )}
        >
          <span lang="ja" aria-hidden className="tracking-normal">
            {eyebrow.jp}
          </span>
          <span aria-hidden className="size-1 rounded-full bg-current opacity-60" />
          {eyebrow.label}
        </p>
        <Heading id={id} className={cn("font-extrabold", Heading === "h1" ? "text-h1" : "text-h2")}>
          {title}
        </Heading>
        {description && <p className="text-body text-fg-muted">{description}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-1.5 self-start rounded-full py-2 font-display font-extrabold text-primary sm:self-auto"
        >
          {action.label}
          <span className="grid size-8 place-items-center rounded-full bg-primary-soft transition-transform duration-200 group-hover:translate-x-1">
            <ArrowRight className="size-4" strokeWidth={2.6} aria-hidden />
          </span>
        </Link>
      )}
    </div>
  );
}
