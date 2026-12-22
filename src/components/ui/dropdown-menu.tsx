"use client";

import { DropdownMenu as RadixMenu } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * Action menu on Radix DropdownMenu: arrow-key navigation, typeahead, Esc and
 * focus return come for free. Use for row actions in admin tables.
 */
export const DropdownMenu = RadixMenu.Root;
export const DropdownMenuTrigger = RadixMenu.Trigger;

export function DropdownMenuContent({ className, align = "end", sideOffset = 6, ...props }: React.ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 min-w-44 rounded-lg border-2 border-ink-800 bg-surface p-1.5 shadow-sticker",
          "data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out",
          className,
        )}
        {...props}
      />
    </RadixMenu.Portal>
  );
}

interface DropdownMenuItemProps extends React.ComponentProps<typeof RadixMenu.Item> {
  tone?: "default" | "danger";
}

export function DropdownMenuItem({ className, tone = "default", ...props }: DropdownMenuItemProps) {
  return (
    <RadixMenu.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-body-sm font-bold outline-none select-none",
        "data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        tone === "danger" ? "text-danger data-highlighted:bg-danger-soft" : "text-fg data-highlighted:bg-sakura-100",
        className,
      )}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof RadixMenu.Separator>) {
  return <RadixMenu.Separator className={cn("my-1 h-0.5 bg-line", className)} {...props} />;
}
