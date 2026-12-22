"use client";

import { X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { Moko, type MokoMood } from "@/components/illustrations/moko";
import { t as messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ store */

export type ToastTone = "success" | "info" | "error";

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
  action?: { label: string; onClick: () => void };
  duration: number;
}

interface ToastState {
  toasts: ToastItem[];
  push: (t: Omit<ToastItem, "id" | "duration" | "tone"> & Partial<Pick<ToastItem, "tone" | "duration">>) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;
const MAX_VISIBLE = 3;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (t) =>
    set((s) => ({
      toasts: [...s.toasts, { tone: "success" as ToastTone, duration: 4500, ...t, id: nextId++ }].slice(-MAX_VISIBLE),
    })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Imperative helper usable from any client event handler. */
export const toast = (t: Parameters<ToastState["push"]>[0]) => useToastStore.getState().push(t);

/* -------------------------------------------------------------------- UI */

const toneStyle: Record<ToastTone, { mood: MokoMood; bar: string }> = {
  success: { mood: "happy", bar: "bg-matcha-300" },
  info: { mood: "wave", bar: "bg-sora-300" },
  error: { mood: "confused", bar: "bg-sakura-400" },
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);

  return (
    <section
      aria-label={messages.common.notifications}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-60 flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-end sm:p-6"
    >
      {/* Live region stays mounted so announcements are reliable */}
      <ol role="status" aria-live="polite" className="flex w-full max-w-sm flex-col gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <ToastCard key={t.id} toast={t} />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}

function ToastCard({ toast: t }: { toast: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const [paused, setPaused] = useState(false);
  const remaining = useRef(t.duration);

  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const timer = setTimeout(() => dismiss(t.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [paused, dismiss, t.id]);

  const style = toneStyle[t.tone];

  return (
    <m.li
      layout
      initial={{ opacity: 0, y: 24, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.16 } }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-lg border-2 border-ink-800 bg-surface py-3 pr-3 pl-4 shadow-[0_4px_0_var(--color-ink-800)]"
    >
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1.5", style.bar)} />
      <Moko mood={style.mood} className="mt-0.5 w-10 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5">
        <p className="font-display text-body-sm font-extrabold text-fg-strong">{t.title}</p>
        {t.description && <p className="text-body-sm text-fg-muted">{t.description}</p>}
        {t.action && (
          <button
            type="button"
            onClick={() => {
              t.action?.onClick();
              dismiss(t.id);
            }}
            className="mt-1 self-start font-display text-body-sm font-extrabold text-primary underline decoration-wavy decoration-sakura-300 underline-offset-4 hover:decoration-primary"
          >
            {t.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismiss(t.id)}
        aria-label={messages.common.dismissNotification}
        className="grid size-8 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg"
      >
        <X className="size-4" strokeWidth={2.5} />
      </button>
    </m.li>
  );
}
