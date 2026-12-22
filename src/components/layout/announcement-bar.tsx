"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";

const MESSAGES = t.announcement.messages;

const INTERVAL = 6000;

/**
 * Rotating announcements. Meets WCAG 2.2.2: auto-rotation pauses on hover/focus,
 * has an explicit pause control, and is off entirely for reduced-motion users.
 */
export function AnnouncementBar() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reduceMotion = useReducedMotion();
  const autoplay = !paused && !hovered && !reduceMotion;

  useEffect(() => {
    if (!autoplay) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % MESSAGES.length), INTERVAL);
    return () => clearInterval(id);
  }, [autoplay]);

  const go = (delta: number) => setIndex((i) => (i + delta + MESSAGES.length) % MESSAGES.length);
  const msg = MESSAGES[index];

  const ctrl =
    "grid size-8 shrink-0 place-items-center rounded-full text-ink-900 transition-colors hover:bg-yuzu-400 [&_svg]:size-4";

  return (
    <div
      className="relative bg-yuzu-300 text-ink-900"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
    >
      <div className="mx-auto flex h-10 max-w-[1240px] items-center gap-1 px-2 sm:px-4" role="region" aria-roledescription="carousel" aria-label={t.announcement.regionLabel}>
        <button type="button" className={ctrl} onClick={() => go(-1)} aria-label={t.announcement.previous}>
          <ChevronLeft strokeWidth={2.6} />
        </button>
        <div className="relative flex h-full flex-1 items-center justify-center overflow-hidden" aria-live={autoplay ? "off" : "polite"}>
          <AnimatePresence mode="wait" initial={false}>
            <m.p
              key={index}
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="truncate text-center font-display text-body-sm font-bold"
            >
              <Link href={msg.href} className="underline-offset-4 hover:underline">
                {msg.text}
              </Link>
            </m.p>
          </AnimatePresence>
        </div>
        <button type="button" className={ctrl} onClick={() => go(1)} aria-label={t.announcement.next}>
          <ChevronRight strokeWidth={2.6} />
        </button>
        <button
          type="button"
          className={ctrl}
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? t.announcement.resume : t.announcement.pause}
          aria-pressed={paused}
        >
          {paused ? <Play strokeWidth={2.6} /> : <Pause strokeWidth={2.6} />}
        </button>
      </div>
    </div>
  );
}
