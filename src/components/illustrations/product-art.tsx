import { cn } from "@/lib/utils";

/**
 * Placeholder product "photography" for the mock-data phase.
 * Every artwork is drawn on the same 400×500 (4:5) canvas with the same
 * sticker style (6px warm-ink outline, flat pastel fills, ground shadow)
 * so product grids stay visually consistent. Real photos replace this later
 * through the same 4:5 media frame in <ProductMedia>.
 */

export type ArtTone = "sakura" | "matcha" | "sora" | "yuzu" | "fuji" | "momo";
export type ArtKind =
  | "mug"
  | "notebook"
  | "candle"
  | "plush"
  | "pouch"
  | "planter"
  | "bowl"
  | "towel"
  | "tote"
  | "pencils"
  | "diffuser"
  | "washi"
  | "stickers"
  | "pen"
  | "storage";

// Full class names so Tailwind can detect them statically.
const FILL: Record<ArtTone, { light: string; main: string; deep: string; stroke: string }> = {
  sakura: { light: "fill-sakura-100", main: "fill-sakura-300", deep: "fill-sakura-500", stroke: "stroke-sakura-500" },
  matcha: { light: "fill-matcha-100", main: "fill-matcha-300", deep: "fill-matcha-500", stroke: "stroke-matcha-500" },
  sora: { light: "fill-sora-100", main: "fill-sora-300", deep: "fill-sora-500", stroke: "stroke-sora-500" },
  yuzu: { light: "fill-yuzu-100", main: "fill-yuzu-300", deep: "fill-yuzu-500", stroke: "stroke-yuzu-500" },
  fuji: { light: "fill-fuji-100", main: "fill-fuji-300", deep: "fill-fuji-500", stroke: "stroke-fuji-500" },
  momo: { light: "fill-momo-100", main: "fill-momo-300", deep: "fill-momo-500", stroke: "stroke-momo-500" },
};

export interface ProductArtProps {
  kind: ArtKind;
  tone: ArtTone;
  accent?: ArtTone;
  /** Kawaii face on the object */
  face?: boolean;
  className?: string;
}

export function ProductArt({ kind, tone, accent = "sakura", face = true, className }: ProductArtProps) {
  const c = FILL[tone];
  const a = FILL[accent];
  const Art = ART[kind];

  return (
    <svg viewBox="0 0 400 500" aria-hidden className={cn("h-full w-full", className)}>
      <ellipse cx="200" cy="436" rx="128" ry="14" className="fill-ink-900/10" />
      <g className="stroke-ink-800" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        <Art c={c} a={a} face={face} />
      </g>
    </svg>
  );
}

type Fills = (typeof FILL)[ArtTone];
type ArtFC = (p: { c: Fills; a: Fills; face: boolean }) => React.ReactNode;

function Face({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="-24" cy="0" r="7" className="fill-ink-800 stroke-none" />
      <circle cx="24" cy="0" r="7" className="fill-ink-800 stroke-none" />
      <circle cx="-22" cy="-2.5" r="2.2" className="fill-white stroke-none" />
      <circle cx="26" cy="-2.5" r="2.2" className="fill-white stroke-none" />
      <ellipse cx="-38" cy="14" rx="10" ry="6" className="fill-sakura-300/80 stroke-none" />
      <ellipse cx="38" cy="14" rx="10" ry="6" className="fill-sakura-300/80 stroke-none" />
      <path d="M-8 10 Q0 18 8 10" className="fill-none" strokeWidth={5} />
    </g>
  );
}

const Mug: ArtFC = ({ c, a, face }) => (
  <>
    <path d="M168 170 C158 150 182 140 172 118" className="fill-none stroke-ink-300" />
    <path d="M222 170 C212 150 236 140 226 118" className="fill-none stroke-ink-300" />
    <path d="M282 250 C338 250 338 360 282 360" className="fill-none" strokeWidth={34} />
    <path d="M282 250 C338 250 338 360 282 360" className={cn("fill-none", c.stroke)} strokeWidth={22} />
    <path d="M114 206 Q114 194 126 194 H274 Q286 194 286 206 V372 Q286 424 234 424 H166 Q114 424 114 372 Z" className={c.main} />
    <path d="M114 380 H286" className="fill-none" />
    <path d="M118 378 H282 Q280 420 234 420 H166 Q120 420 118 378 Z" className={cn(a.main, "stroke-none")} />
    <ellipse cx="200" cy="200" rx="80" ry="7" className={cn(c.light, "stroke-none")} />
    {face && <Face x={200} y={294} />}
  </>
);

const Notebook: ArtFC = ({ c, a, face }) => (
  <g transform="rotate(-5 200 280)">
    <rect x="116" y="130" width="176" height="290" rx="16" className={c.main} />
    <path d="M150 133 V417" className="fill-none" />
    <rect x="119" y="133" width="31" height="284" rx="12" className={cn(c.deep, "stroke-none")} />
    <rect x="178" y="180" width="88" height="56" rx="12" className="fill-white" />
    <path d="M194 200 H250 M194 218 H232" className="fill-none stroke-ink-300" strokeWidth={5} />
    <rect x="262" y="130" width="14" height="290" className={a.deep} strokeWidth={4} />
    {face ? <Face x={222} y={318} scale={0.8} /> : null}
  </g>
);

const Candle: ArtFC = ({ c, a }) => (
  <>
    <path d="M200 160 C184 186 186 210 200 216 C214 210 216 186 200 160 Z" className="fill-yuzu-300" />
    <path d="M200 186 C193 198 194 206 200 209 C206 206 207 198 200 186 Z" className="fill-yuzu-100 stroke-none" />
    <path d="M200 218 V250" className="fill-none" />
    <rect x="124" y="226" width="152" height="198" rx="28" className="fill-white/80" />
    <path d="M130 262 H270 V394 Q270 418 246 418 H154 Q130 418 130 394 Z" className={cn(c.main, "stroke-none")} />
    <path d="M130 262 H270" className="fill-none" strokeWidth={4} />
    <rect x="148" y="310" width="104" height="58" rx="14" className={a.light} />
    <path d="M176 340 C176 326 190 320 204 322 C204 336 192 342 176 340 Z" className="fill-matcha-400" strokeWidth={4} />
    <path d="M214 332 H236 M214 346 H230" className="fill-none stroke-ink-300" strokeWidth={4} />
    <path d="M140 248 C140 236 148 232 156 232" className="fill-none stroke-white" strokeWidth={8} />
  </>
);

const Plush: ArtFC = ({ c, a }) => (
  <>
    <g transform="rotate(-12 160 200)">
      <ellipse cx="160" cy="200" rx="30" ry="80" className={c.main} />
      <ellipse cx="160" cy="206" rx="14" ry="56" className={cn(a.main, "stroke-none")} />
    </g>
    <g transform="rotate(12 240 200)">
      <ellipse cx="240" cy="200" rx="30" ry="80" className={c.main} />
      <ellipse cx="240" cy="206" rx="14" ry="56" className={cn(a.main, "stroke-none")} />
    </g>
    <path d="M86 350 C86 280 136 250 200 250 C264 250 314 280 314 350 C314 404 266 426 200 426 C134 426 86 404 86 350 Z" className={c.main} />
    <ellipse cx="200" cy="380" rx="62" ry="34" className={cn(c.light, "stroke-none")} />
    <ellipse cx="146" cy="424" rx="30" ry="14" className={c.main} />
    <ellipse cx="254" cy="424" rx="30" ry="14" className={c.main} />
    <Face x={200} y={322} />
    <path d="M300 300 l10 -10 M308 318 l14 -4" className="fill-none stroke-ink-300" strokeWidth={5} />
  </>
);

const Pouch: ArtFC = ({ c, a, face }) => (
  <>
    <path d="M108 252 Q110 228 134 228 H266 Q290 228 292 252 L302 390 Q304 424 270 424 H130 Q96 424 98 390 Z" className={c.main} />
    <path d="M112 262 H288" className="fill-none" strokeDasharray="2 14" strokeWidth={8} />
    <circle cx="276" cy="262" r="9" className="fill-white" strokeWidth={5} />
    <path d="M276 271 L284 306" className="fill-none" strokeWidth={5} />
    <ellipse cx="287" cy="314" rx="10" ry="12" className={a.deep} strokeWidth={5} />
    {[
      [140, 380],
      [250, 392],
      [150, 300],
    ].map(([x, y]) => (
      <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} className="stroke-none">
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} transform={`rotate(${r}) translate(0 -8)`} rx="5" ry="8" className={a.light} />
        ))}
        <circle r="4" className="fill-yuzu-400" />
      </g>
    ))}
    {face && <Face x={208} y={330} scale={0.85} />}
  </>
);

const Planter: ArtFC = ({ c, a, face }) => (
  <>
    <path d="M200 300 C170 260 150 200 168 150 C196 180 206 240 200 300 Z" className="fill-matcha-400" />
    <path d="M200 300 C230 250 262 214 300 210 C290 256 250 290 200 300 Z" className="fill-matcha-300" />
    <path d="M200 300 C170 280 120 270 98 232 C140 222 186 252 200 300 Z" className="fill-matcha-500" />
    <path d="M128 330 H272 L258 414 Q256 424 246 424 H154 Q144 424 142 414 Z" className={c.main} />
    <rect x="116" y="296" width="168" height="40" rx="14" className={a.main} />
    {face && <Face x={200} y={372} scale={0.75} />}
  </>
);

const Bowl: ArtFC = ({ c, a }) => (
  <>
    <path d="M130 262 C130 206 162 176 200 176 C238 176 270 206 270 262 Z" className="fill-white" />
    <Face x={200} y={230} scale={0.7} />
    <path d="M96 262 H304 Q304 400 200 404 Q96 400 96 262 Z" className={c.main} />
    <path d="M110 300 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 t30 0" className={cn("fill-none", a.stroke)} strokeWidth={6} />
    <rect x="160" y="402" width="80" height="22" rx="8" className={c.deep} />
    <path d="M60 252 L300 168" className="fill-none" strokeWidth={14} />
    <path d="M60 252 L300 168" className="fill-none stroke-momo-200" strokeWidth={6} />
    <path d="M72 270 L316 196" className="fill-none" strokeWidth={14} />
    <path d="M72 270 L316 196" className="fill-none stroke-momo-200" strokeWidth={6} />
  </>
);

const Towel: ArtFC = ({ c, a }) => (
  <>
    <rect x="96" y="334" width="208" height="88" rx="22" className={a.main} />
    <path d="M110 362 H290" className="fill-none stroke-white" strokeWidth={6} strokeDasharray="1 14" />
    <rect x="110" y="250" width="180" height="88" rx="22" className={c.main} />
    <path d="M124 278 H276" className="fill-none stroke-white" strokeWidth={6} strokeDasharray="1 14" />
    <path d="M232 250 V214 Q232 204 242 204 H256 Q266 204 266 214 V250" className="fill-white" strokeWidth={5} />
    <g transform="translate(176 300)" className="stroke-none">
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} transform={`rotate(${r}) translate(0 -10)`} rx="7" ry="10" className="fill-white" />
      ))}
      <circle r="5" className="fill-yuzu-400" />
    </g>
    <rect x="270" y="168" width="70" height="44" rx="18" className="fill-white" />
    <circle cx="292" cy="184" r="5" className="fill-sora-200 stroke-none" />
    <circle cx="316" cy="194" r="7" className="fill-sora-200 stroke-none" />
  </>
);

const Tote: ArtFC = ({ c, a, face }) => (
  <>
    <path d="M150 230 C150 150 250 150 250 230" className="fill-none" strokeWidth={26} />
    <path d="M150 230 C150 150 250 150 250 230" className={cn("fill-none", a.stroke)} strokeWidth={14} />
    <rect x="110" y="226" width="180" height="198" rx="18" className={c.main} />
    <rect x="144" y="320" width="112" height="76" rx="14" className={c.light} />
    {face ? <Face x={200} y={274} scale={0.75} /> : null}
    <path d="M176 364 C176 344 196 336 214 338 C214 356 198 366 176 364 Z" className="fill-matcha-400" strokeWidth={4} />
  </>
);

const Pencils: ArtFC = ({ c, a, face }) => (
  <>
    {[
      { x: 150, h: 170, rot: -10, cls: "fill-sakura-300" },
      { x: 196, h: 200, rot: 0, cls: "fill-sora-300" },
      { x: 244, h: 180, rot: 10, cls: "fill-yuzu-300" },
    ].map((p) => (
      <g key={p.x} transform={`rotate(${p.rot} ${p.x} 320)`}>
        <rect x={p.x - 16} y={320 - p.h} width="32" height={p.h} rx="4" className={p.cls} />
        <path d={`M${p.x - 16} ${320 - p.h} L${p.x} ${290 - p.h} L${p.x + 16} ${320 - p.h} Z`} className="fill-mochi-200" />
        <path d={`M${p.x - 6} ${300 - p.h} L${p.x} ${290 - p.h} L${p.x + 6} ${300 - p.h} Z`} className="fill-ink-800" strokeWidth={3} />
      </g>
    ))}
    <path d="M124 292 H276 L264 414 Q262 424 252 424 H148 Q138 424 136 414 Z" className={c.main} />
    <path d="M128 318 H272" className={cn("fill-none", a.stroke)} strokeWidth={10} />
    {face && <Face x={200} y={366} scale={0.7} />}
  </>
);

const Diffuser: ArtFC = ({ c, a }) => (
  <>
    {[-26, -12, 4, 18].map((r) => (
      <path key={r} d="M200 250 L200 96" transform={`rotate(${r} 200 250)`} className="fill-none stroke-momo-700" strokeWidth={5} />
    ))}
    <rect x="178" y="232" width="44" height="46" rx="8" className={a.deep} />
    <path d="M186 276 C120 290 112 330 112 356 C112 404 150 424 200 424 C250 424 288 404 288 356 C288 330 280 290 214 276 Z" className={c.main} />
    <path d="M118 354 C130 342 160 338 200 344 C240 350 270 344 282 336 C286 346 288 352 288 356 C288 404 250 424 200 424 C150 424 112 404 112 356 Z" className={cn(c.deep, "stroke-none")} opacity={0.55} />
    <rect x="160" y="318" width="80" height="44" rx="12" className="fill-white" />
    <path d="M178 334 H222 M184 348 H216" className="fill-none stroke-ink-300" strokeWidth={4} />
    <path d="M136 324 C140 310 150 300 162 296" className="fill-none stroke-white" strokeWidth={8} />
  </>
);

const Washi: ArtFC = ({ c, a }) => (
  <>
    <path d="M262 318 H318 V404 l-7 9 l-7 -9 l-7 9 l-7 -9 l-7 9 l-7 -9 l-7 9 l-7 -9 Z" className={c.main} />
    {[340, 372].map((y) => (
      <circle key={y} cx="290" cy={y} r="7" className={cn(a.main, "stroke-none")} />
    ))}
    <circle cx="190" cy="290" r="112" className={c.main} />
    {Array.from({ length: 10 }, (_, i) => {
      const ang = (i / 10) * Math.PI * 2;
      return (
        <circle
          key={i}
          cx={190 + Math.cos(ang) * 84}
          cy={290 + Math.sin(ang) * 84}
          r={i % 2 ? 7 : 10}
          className={cn(i % 2 ? "fill-white" : a.main, "stroke-none")}
        />
      );
    })}
    <circle cx="190" cy="290" r="58" className="fill-mochi-100" />
    <circle cx="190" cy="290" r="42" className="fill-white/70" strokeWidth={4} />
    <path d="M118 232 C128 214 144 200 164 192" className="fill-none stroke-white" strokeWidth={9} />
  </>
);

const Stickers: ArtFC = ({ c, a }) => (
  <g transform="rotate(-4 200 280)">
    <path d="M128 132 H272 Q290 132 290 150 V362 L248 420 H128 Q110 420 110 402 V150 Q110 132 128 132 Z" className="fill-white" />
    <path d="M290 362 L248 420 L252 376 Q254 364 266 364 Z" className={c.light} strokeWidth={5} />
    <path
      transform="translate(160 200)"
      d="M0 26 C-30 6 -34 -8 -34 -16 C-34 -28 -24 -36 -14 -36 C-7 -36 -2 -32 0 -26 C2 -32 7 -36 14 -36 C24 -36 34 -28 34 -16 C34 -8 30 6 0 26 Z"
      className={a.main}
      strokeWidth={5}
    />
    <path
      transform="translate(242 200)"
      d="M0 -34 L10 -11 L34 -9 L16 7 L21 31 L0 19 L-21 31 L-16 7 L-34 -9 L-10 -11 Z"
      className="fill-yuzu-300"
      strokeWidth={5}
    />
    <circle cx="162" cy="294" r="36" className="fill-mochi-50" strokeWidth={5} />
    <Face x={162} y={294} scale={0.55} />
    <path d="M220 318 C214 284 238 260 274 262 C276 296 254 320 220 318 Z" className={c.main} strokeWidth={5} />
    <path d="M226 312 C238 298 250 286 264 272" className="fill-none" strokeWidth={3.5} />
    <g transform="translate(168 372)" className="stroke-none">
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} transform={`rotate(${r}) translate(0 -11)`} rx="8" ry="11" className="fill-sakura-300" />
      ))}
      <circle r="6" className="fill-yuzu-400" />
    </g>
  </g>
);

const Pen: ArtFC = ({ c, a, face }) => {
  const one = (fill: Fills, cap: Fills, withFace: boolean) => (
    <>
      <path d="M182 382 L200 430 L218 382 Z" className="fill-mochi-200" />
      <path d="M195 416 L200 430 L205 416 Z" className="fill-ink-800" strokeWidth={3} />
      <rect x="178" y="120" width="44" height="266" rx="20" className={fill.main} />
      <rect x="178" y="310" width="44" height="60" rx="6" className={cn(fill.light, "stroke-none")} />
      <path d="M178 310 H222 M178 370 H222" className="fill-none" strokeWidth={4} />
      <rect x="178" y="108" width="44" height="40" rx="18" className={cap.deep} />
      <path d="M214 128 V222 Q214 232 206 232" className="fill-none" strokeWidth={6} />
      {withFace && <Face x={200} y={250} scale={0.42} />}
    </>
  );
  return (
    <>
      <g transform="rotate(24 200 270)">{one(a, c, false)}</g>
      <g transform="rotate(-14 200 270)">{one(c, a, face)}</g>
    </>
  );
};

const Storage: ArtFC = ({ c, a, face }) => (
  <>
    <rect x="138" y="196" width="124" height="96" rx="14" className={a.main} />
    <rect x="130" y="186" width="140" height="26" rx="10" className={a.deep} />
    <rect x="170" y="232" width="60" height="34" rx="8" className="fill-white" strokeWidth={4} />
    <path d="M184 249 H216" className="fill-none stroke-ink-300" strokeWidth={4} />
    <rect x="100" y="300" width="200" height="124" rx="18" className={c.main} />
    <rect x="90" y="288" width="220" height="30" rx="12" className={c.deep} />
    <rect x="176" y="334" width="48" height="14" rx="7" className="fill-ink-800/80 stroke-none" />
    {face && <Face x={200} y={384} scale={0.7} />}
    <path d="M112 330 V400" className="fill-none stroke-white" strokeWidth={8} />
  </>
);

const ART: Record<ArtKind, ArtFC> = {
  mug: Mug,
  notebook: Notebook,
  candle: Candle,
  plush: Plush,
  pouch: Pouch,
  planter: Planter,
  bowl: Bowl,
  towel: Towel,
  tote: Tote,
  pencils: Pencils,
  diffuser: Diffuser,
  washi: Washi,
  stickers: Stickers,
  pen: Pen,
  storage: Storage,
};
