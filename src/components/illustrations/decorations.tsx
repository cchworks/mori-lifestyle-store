import { cn } from "@/lib/utils";

/** All decorations are purely ornamental: aria-hidden and pointer-events-none. */
type DecoProps = { className?: string };

const base = "pointer-events-none select-none";

export function Sparkle({ className }: DecoProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn(base, "size-6 fill-yuzu-400", className)}>
      <path d="M12 0 C13 7 17 11 24 12 C17 13 13 17 12 24 C11 17 7 13 0 12 C7 11 11 7 12 0 Z" />
    </svg>
  );
}

export function SakuraFlower({ className }: DecoProps) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn(base, "size-8", className)}>
      <g transform="translate(20 20)">
        {[0, 72, 144, 216, 288].map((r) => (
          <path
            key={r}
            transform={`rotate(${r})`}
            d="M0 -2 C-6 -8 -7 -15 -3 -18 L0 -15 L3 -18 C7 -15 6 -8 0 -2 Z"
            className="fill-sakura-300"
          />
        ))}
        <circle r="3" className="fill-yuzu-400" />
      </g>
    </svg>
  );
}

export function Cloud({ className }: DecoProps) {
  return (
    <svg viewBox="0 0 80 40" aria-hidden className={cn(base, "w-20 fill-white", className)}>
      <path d="M18 38 C8 38 2 32 2 25 C2 18 8 13 15 13 C17 6 24 2 31 2 C40 2 46 8 47 15 C49 13 52 12 55 12 C63 12 69 17 70 24 C75 25 78 29 78 33 C78 36 76 38 72 38 Z" />
    </svg>
  );
}

export function Heart({ className }: DecoProps) {
  return (
    <svg viewBox="0 0 24 22" aria-hidden className={cn(base, "size-5 fill-sakura-400", className)}>
      <path d="M12 21 C3 14 0 10 0 6.2 C0 2.8 2.7 0 6 0 C8.3 0 10.6 1.3 12 3.4 C13.4 1.3 15.7 0 18 0 C21.3 0 24 2.8 24 6.2 C24 10 21 14 12 21 Z" />
    </svg>
  );
}

/** Hand-drawn underline for highlighted words in headings. */
export function Squiggle({ className }: DecoProps) {
  return (
    <svg
      viewBox="0 0 200 16"
      preserveAspectRatio="none"
      aria-hidden
      className={cn(base, "h-3 w-full fill-none stroke-sakura-400", className)}
    >
      <path d="M3 11 C30 3 45 3 68 9 C92 15 108 4 132 6 C156 8 172 13 197 5" strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
}

/** Soft wave used between sections. `className` should set the fill color. */
export function WaveDivider({ className, flip = false }: DecoProps & { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 1440 48"
      preserveAspectRatio="none"
      aria-hidden
      className={cn(base, "block h-6 w-full md:h-10", flip && "rotate-180", className)}
    >
      <path d="M0 24 C120 4 240 4 360 24 C480 44 600 44 720 24 C840 4 960 4 1080 24 C1200 44 1320 44 1440 24 V48 H0 Z" />
    </svg>
  );
}

/** Small leaf mark used in the logo and list bullets. */
export function LeafMark({ className }: DecoProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn(base, "size-5", className)}>
      <path
        d="M5 19 C4 10 10 4 20 4 C20 14 14 20 5 19 Z"
        className="fill-matcha-400 stroke-ink-800"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <path d="M6 18 C9 14 12 11 16 8" className="fill-none stroke-ink-800" strokeWidth={1.6} strokeLinecap="round" />
    </svg>
  );
}
