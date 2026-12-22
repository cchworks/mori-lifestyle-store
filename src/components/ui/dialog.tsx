"use client";

import { X } from "lucide-react";
import { Dialog as RadixDialog } from "radix-ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Modal & Sheet built on Radix Dialog: focus trap, Esc to close, scroll lock
 * and focus return come for free. Enter/exit motion is CSS keyframes keyed on
 * data-state, so Radix can wait for the exit animation before unmounting.
 */

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

function Overlay() {
  return (
    <RadixDialog.Overlay
      className={cn(
        "fixed inset-0 z-50 bg-ink-900/35 backdrop-blur-[3px]",
        "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out",
      )}
    />
  );
}

function CloseButton({ className }: { className?: string }) {
  return (
    <RadixDialog.Close
      aria-label={t.common.close}
      className={cn(
        "grid size-10 place-items-center rounded-full text-fg transition-[background-color,rotate] duration-200 hover:rotate-90 hover:bg-sakura-100",
        className,
      )}
    >
      <X className="size-5" strokeWidth={2.5} />
    </RadixDialog.Close>
  );
}

interface ModalContentProps extends Omit<React.ComponentProps<typeof RadixDialog.Content>, "title"> {
  title: string;
  description?: string;
  /** Decorative illustration rendered above the title */
  illustration?: React.ReactNode;
  footer?: React.ReactNode;
}

export function ModalContent({ title, description, illustration, footer, className, children, ...props }: ModalContentProps) {
  return (
    <RadixDialog.Portal>
      <Overlay />
      <div className="pointer-events-none fixed inset-0 z-50 grid place-items-end p-3 sm:place-items-center sm:p-6">
        <RadixDialog.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "pointer-events-auto relative flex max-h-[min(88dvh,44rem)] w-full max-w-md flex-col overflow-hidden",
            "rounded-xl border-2 border-ink-800 bg-surface shadow-[0_6px_0_var(--color-ink-800)]",
            "data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out focus-visible:outline-none",
            className,
          )}
          {...props}
        >
          <div className="flex flex-col gap-2 overflow-y-auto px-6 pt-6 pb-6 sm:px-8">
            {illustration && <div className="mb-1 flex justify-center">{illustration}</div>}
            <RadixDialog.Title className={cn("font-display text-h3 font-extrabold", illustration && "text-center")}>
              {title}
            </RadixDialog.Title>
            {description ? (
              <RadixDialog.Description className={cn("text-body-sm text-fg-muted", illustration && "text-center")}>
                {description}
              </RadixDialog.Description>
            ) : null}
            {children && <div className="mt-3">{children}</div>}
          </div>
          {footer && (
            <div className="flex flex-col-reverse gap-3 border-t-2 border-dashed border-line bg-surface-muted px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
              {footer}
            </div>
          )}
          <CloseButton className="absolute top-3 right-3" />
        </RadixDialog.Content>
      </div>
    </RadixDialog.Portal>
  );
}

interface SheetContentProps extends Omit<React.ComponentProps<typeof RadixDialog.Content>, "title"> {
  side?: "left" | "right";
  title: React.ReactNode;
  /** Visually hidden description for screen readers */
  srDescription?: string;
  footer?: React.ReactNode;
}

export function SheetContent({ side = "right", title, srDescription, footer, className, children, ...props }: SheetContentProps) {
  return (
    <RadixDialog.Portal>
      <Overlay />
      <RadixDialog.Content
        {...(srDescription ? {} : { "aria-describedby": undefined })}
        className={cn(
          "fixed inset-y-0 z-50 flex w-[min(100vw,26rem)] flex-col bg-canvas shadow-overlay focus-visible:outline-none",
          side === "right"
            ? "right-0 rounded-l-xl data-[state=open]:animate-slide-in-right data-[state=closed]:animate-slide-out-right"
            : "left-0 rounded-r-xl data-[state=open]:animate-slide-in-left data-[state=closed]:animate-slide-out-left",
          className,
        )}
        {...props}
      >
        <header className="flex items-center justify-between gap-3 border-b-2 border-dashed border-line px-5 py-4">
          <RadixDialog.Title className="flex items-center gap-2 font-display text-h3 font-extrabold">{title}</RadixDialog.Title>
          <CloseButton />
        </header>
        {srDescription ? (
          <RadixDialog.Description className="sr-only">{srDescription}</RadixDialog.Description>
        ) : null}
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && (
          <footer className="border-t-2 border-dashed border-line bg-surface px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        )}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
