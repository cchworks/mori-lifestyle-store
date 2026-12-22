import { Moko, type MokoMood } from "@/components/illustrations/moko";
import { Sparkle } from "@/components/illustrations/decorations";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  mood?: MokoMood;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  size?: "sm" | "md";
  className?: string;
}

/** Every empty or error view uses Moko, says what happened and what to do next. */
export function EmptyState({ mood = "confused", title, description, action, size = "md", className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center text-center", size === "md" ? "gap-4 py-14" : "gap-3 py-8", className)}>
      <div className="relative">
        <span aria-hidden className="absolute inset-x-2 bottom-1 top-4 rounded-full bg-sakura-100" />
        <Moko mood={mood} className={cn("relative motion-safe:animate-float", size === "md" ? "w-32" : "w-24")} />
        <Sparkle className="absolute -top-1 -right-3 size-5" />
        <Sparkle className="absolute top-8 -left-4 size-3.5 fill-sora-300" />
      </div>
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className={cn("font-display font-extrabold", size === "md" ? "text-h3" : "text-body-lg")}>{title}</h3>
        {description && <p className="text-body-sm text-fg-muted">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
