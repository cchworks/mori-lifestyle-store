import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge must know MORI's custom token names, otherwise e.g.
 * `text-h2` (font-size) and `text-fg` (color) would be treated as conflicts.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "h1", "h2", "h3", "body-lg", "body", "body-sm", "caption"],
      shadow: ["soft", "lift", "pop", "sticker", "overlay"],
      ease: ["soft", "bounce"],
      animate: ["float", "wiggle", "shimmer", "spin-slow", "fade-in", "fade-out", "pop-in", "pop-out"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
