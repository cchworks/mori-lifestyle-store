import { cn } from "@/lib/utils";

export type MokoMood = "happy" | "wave" | "confused" | "sleepy" | "love" | "lost";

interface MokoProps {
  mood?: MokoMood;
  className?: string;
  /** Pass a title only when Moko conveys meaning; otherwise it is decorative. */
  title?: string;
}

/**
 * Moko — MORI's original mascot: a little mochi forest spirit with a leaf on its head.
 * Colors come from design tokens via Tailwind fill/stroke utilities.
 */
export function Moko({ mood = "happy", className, title }: MokoProps) {
  const a11y = title
    ? ({ role: "img", "aria-label": title } as const)
    : ({ "aria-hidden": true } as const);

  return (
    <svg viewBox="0 0 120 120" className={cn("h-auto w-24", className)} {...a11y}>
      <g className="stroke-ink-800" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
        {/* shadow */}
        <ellipse cx="60" cy="110" rx="34" ry="5" className="fill-ink-900/10 stroke-none" />

        {mood === "wave" && (
          <path d="M98 66 C108 60 112 48 106 44 C100 40 94 52 92 62" className="fill-mochi-50" />
        )}

        {/* body */}
        <path
          d="M18 80 C18 47 38 30 60 30 C82 30 102 47 102 80 C102 99 85 106 60 106 C35 106 18 99 18 80 Z"
          className="fill-mochi-50"
        />
        {/* belly highlight */}
        <path d="M30 62 C34 50 42 43 50 40" className="fill-none stroke-white" strokeWidth={5} />

        {/* leaf */}
        <path d="M60 31 C60 24 61 20 63 16" className="fill-none" />
        <path d="M63 17 C62 6 72 0 84 2 C83 13 75 19 63 17 Z" className="fill-matcha-400" />
        <path d="M66 15 C71 11 75 8 79 6" className="fill-none stroke-matcha-700" strokeWidth={2} />

        {/* cheeks */}
        <ellipse cx="38" cy="82" rx="7" ry="4.5" className="fill-sakura-300 stroke-none" />
        <ellipse cx="82" cy="82" rx="7" ry="4.5" className="fill-sakura-300 stroke-none" />

        <Face mood={mood} />
      </g>
    </svg>
  );
}

function Face({ mood }: { mood: MokoMood }) {
  switch (mood) {
    case "sleepy":
      return (
        <>
          <path d="M42 72 Q47 76 52 72" className="fill-none" strokeWidth={3} />
          <path d="M68 72 Q73 76 78 72" className="fill-none" strokeWidth={3} />
          <ellipse cx="60" cy="84" rx="3" ry="3.5" className="fill-ink-800 stroke-none" />
          <text x="92" y="38" className="fill-sora-500 stroke-none font-display text-[16px] font-extrabold">
            z
          </text>
          <text x="102" y="26" className="fill-sora-400 stroke-none font-display text-[11px] font-extrabold">
            z
          </text>
        </>
      );
    case "love":
      return (
        <>
          <Heart x={47} y={71} />
          <Heart x={73} y={71} />
          <path d="M53 80 Q60 90 67 80 Z" className="fill-sakura-500" strokeWidth={3} />
        </>
      );
    case "confused":
      return (
        <>
          <Eyes />
          <path d="M51 84 q3 -3 6 0 t6 0 t6 0" className="fill-none" strokeWidth={3} />
          <path d="M96 46 C96 46 90 54 90 58 A6 6 0 0 0 102 58 C102 54 96 46 96 46 Z" className="fill-sora-200" strokeWidth={2.5} />
        </>
      );
    case "lost":
      return (
        <>
          <circle cx="44" cy="71" r="4.5" className="fill-ink-800 stroke-none" />
          <circle cx="70" cy="71" r="4.5" className="fill-ink-800 stroke-none" />
          <circle cx="45.5" cy="69.5" r="1.4" className="fill-white stroke-none" />
          <circle cx="71.5" cy="69.5" r="1.4" className="fill-white stroke-none" />
          <ellipse cx="58" cy="85" rx="3.5" ry="4" className="fill-none" strokeWidth={3} />
          <text x="94" y="40" className="fill-fuji-500 stroke-none font-display text-[26px] font-extrabold">
            ?
          </text>
        </>
      );
    case "wave":
    case "happy":
    default:
      return (
        <>
          <Eyes />
          <path d="M54 80 Q60 87 66 80" className="fill-none" strokeWidth={3} />
        </>
      );
  }
}

function Eyes() {
  return (
    <>
      <circle cx="47" cy="71" r="4.5" className="fill-ink-800 stroke-none" />
      <circle cx="73" cy="71" r="4.5" className="fill-ink-800 stroke-none" />
      <circle cx="48.5" cy="69.5" r="1.4" className="fill-white stroke-none" />
      <circle cx="74.5" cy="69.5" r="1.4" className="fill-white stroke-none" />
    </>
  );
}

function Heart({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x - 6} ${y - 6})`}
      d="M6 11 C1 7 0 5 0 3.4 C0 1.5 1.5 0 3.3 0 C4.5 0 5.4 .6 6 1.6 C6.6 .6 7.5 0 8.7 0 C10.5 0 12 1.5 12 3.4 C12 5 11 7 6 11 Z"
      className="fill-sakura-600 stroke-none"
    />
  );
}
