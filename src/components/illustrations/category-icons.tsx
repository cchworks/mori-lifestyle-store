import { cn } from "@/lib/utils";

export type CategoryIconKey =
  | "stationery"
  | "home"
  | "kitchen"
  | "bath"
  | "scents"
  | "plush"
  | "bags"
  | "seasonal"
  | "notebook"
  | "tape"
  | "storage";

/** Sticker-style category illustrations, 80×80 canvas, 3.5px warm-ink outline. */
export function CategoryIcon({ name, className }: { name: CategoryIconKey; className?: string }) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden className={cn("size-16", className)}>
      <g className="stroke-ink-800" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name]}
      </g>
    </svg>
  );
}

const ICONS: Record<CategoryIconKey, React.ReactNode> = {
  stationery: (
    <g transform="rotate(35 40 40)">
      <rect x="31" y="14" width="18" height="44" rx="3" className="fill-yuzu-300" />
      <rect x="31" y="14" width="18" height="9" rx="3" className="fill-sakura-300" />
      <path d="M31 58 L40 72 L49 58 Z" className="fill-mochi-200" />
      <path d="M37 67 L40 72 L43 67 Z" className="fill-ink-800" strokeWidth={2} />
      <path d="M40 26 V54" className="fill-none stroke-yuzu-600" strokeWidth={2.5} />
    </g>
  ),
  home: (
    <>
      <path d="M14 38 L40 16 L66 38" className="fill-none" />
      <path d="M20 34 V64 H60 V34 L40 18 Z" className="fill-momo-200" />
      <rect x="34" y="44" width="12" height="20" rx="5" className="fill-sakura-300" />
      <circle cx="40" cy="32" r="4" className="fill-yuzu-300" strokeWidth={2.5} />
    </>
  ),
  kitchen: (
    <>
      <path d="M14 26 L52 16 M18 32 L56 22" className="fill-none" strokeWidth={4} />
      <path d="M12 40 H68 Q68 66 40 66 Q12 66 12 40 Z" className="fill-sora-300" />
      <path d="M20 48 q5 -4 10 0 t10 0 t10 0 t10 0" className="fill-none stroke-white" strokeWidth={3} />
    </>
  ),
  bath: (
    <>
      <path d="M40 12 C40 12 22 34 22 46 C22 56 30 64 40 64 C50 64 58 56 58 46 C58 34 40 12 40 12 Z" className="fill-sora-200" />
      <circle cx="33" cy="47" r="3" className="fill-ink-800 stroke-none" />
      <circle cx="47" cy="47" r="3" className="fill-ink-800 stroke-none" />
      <path d="M37 54 Q40 57 43 54" className="fill-none" strokeWidth={2.5} />
      <circle cx="62" cy="22" r="5" className="fill-white" strokeWidth={2.5} />
      <circle cx="16" cy="28" r="3.5" className="fill-white" strokeWidth={2.5} />
    </>
  ),
  scents: (
    <>
      <path d="M40 10 C33 21 34 30 40 32 C46 30 47 21 40 10 Z" className="fill-yuzu-300" />
      <rect x="22" y="36" width="36" height="34" rx="9" className="fill-fuji-200" />
      <path d="M40 32 V40" className="fill-none" />
      <rect x="28" y="48" width="24" height="12" rx="4" className="fill-white" strokeWidth={2.5} />
    </>
  ),
  plush: (
    <>
      <ellipse cx="29" cy="24" rx="7" ry="16" transform="rotate(-12 29 24)" className="fill-sakura-200" />
      <ellipse cx="51" cy="24" rx="7" ry="16" transform="rotate(12 51 24)" className="fill-sakura-200" />
      <ellipse cx="40" cy="50" rx="24" ry="20" className="fill-sakura-200" />
      <circle cx="32" cy="48" r="3" className="fill-ink-800 stroke-none" />
      <circle cx="48" cy="48" r="3" className="fill-ink-800 stroke-none" />
      <path d="M36 55 Q38 58 40 55 Q42 58 44 55" className="fill-none" strokeWidth={2.5} />
    </>
  ),
  bags: (
    <>
      <path d="M30 34 C30 18 50 18 50 34" className="fill-none" strokeWidth={4} />
      <rect x="16" y="32" width="48" height="38" rx="8" className="fill-matcha-200" />
      <path d="M34 54 C34 46 42 43 48 44 C48 51 42 55 34 54 Z" className="fill-matcha-400" strokeWidth={2.5} />
    </>
  ),
  seasonal: (
    <g transform="translate(40 40)">
      {[0, 72, 144, 216, 288].map((r) => (
        <path
          key={r}
          transform={`rotate(${r})`}
          d="M0 -3 C-10 -12 -12 -24 -5 -29 L0 -24 L5 -29 C12 -24 10 -12 0 -3 Z"
          className="fill-sakura-200"
        />
      ))}
      <circle r="6" className="fill-yuzu-300" />
    </g>
  ),
  notebook: (
    <g transform="rotate(-6 40 40)">
      <rect x="18" y="12" width="44" height="56" rx="5" className="fill-sora-200" />
      <rect x="18" y="12" width="10" height="56" rx="4" className="fill-sora-400" />
      <rect x="34" y="22" width="20" height="12" rx="3" className="fill-white" strokeWidth={2.5} />
      <path d="M55 12 V68" className="fill-none stroke-sakura-500" strokeWidth={3.5} />
    </g>
  ),
  tape: (
    <>
      <path d="M48 50 H64 V70 l-4 -3 l-4 3 l-4 -3 l-4 3 Z" className="fill-sakura-200" />
      <circle cx="36" cy="38" r="24" className="fill-sakura-200" />
      <circle cx="28" cy="26" r="2.5" className="fill-sakura-400 stroke-none" />
      <circle cx="50" cy="34" r="2.5" className="fill-matcha-400 stroke-none" />
      <circle cx="24" cy="48" r="2.5" className="fill-yuzu-400 stroke-none" />
      <circle cx="36" cy="38" r="11" className="fill-white" />
    </>
  ),
  storage: (
    <>
      <rect x="14" y="32" width="52" height="36" rx="6" className="fill-momo-200" />
      <rect x="10" y="24" width="60" height="12" rx="4" className="fill-momo-300" />
      <rect x="32" y="44" width="16" height="5" rx="2.5" className="fill-ink-800 stroke-none" />
      <path d="M28 16 L34 22 M40 12 V20 M52 16 L46 22" className="fill-none stroke-yuzu-500" strokeWidth={3} />
    </>
  ),
};
