import { HandHeart, Leaf, PackageOpen } from "lucide-react";
import Link from "next/link";
import { Cloud, Sparkle, WaveDivider } from "@/components/illustrations/decorations";
import { Moko } from "@/components/illustrations/moko";
import { Container, Highlight } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

const valueStyles = [
  { icon: Leaf, tone: "bg-matcha-200 text-matcha-900" },
  { icon: HandHeart, tone: "bg-sakura-200 text-sakura-900" },
  { icon: PackageOpen, tone: "bg-yuzu-200 text-yuzu-900" },
];
const values = t.home.story.values.map((v, i) => ({ ...v, ...valueStyles[i] }));

export function BrandStory() {
  return (
    <section aria-labelledby="story-title" className="relative mt-8">
      <WaveDivider className="fill-sora-50" />
      <div className="bg-sora-50 py-14 md:py-20">
        <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <ForestScene />

          <div className="flex flex-col items-start gap-5">
            <p className="inline-flex items-center gap-2 rounded-full bg-sora-100 px-3 py-1 font-display text-caption font-extrabold tracking-[0.08em] text-sora-800 uppercase">
              <span lang="ja" aria-hidden className="tracking-normal">
                {t.home.story.eyebrowJp}
              </span>
              <span aria-hidden className="size-1 rounded-full bg-current opacity-60" />
              {t.home.story.eyebrow}
            </p>
            <h2 id="story-title" className="text-h1 font-extrabold">
              {t.home.story.titleBefore}
              <Highlight className="stroke-sora-400">{t.home.story.titleHighlight}</Highlight>
              {t.home.story.titleAfter}
            </h2>
            <p className="text-body-lg text-fg-muted">{t.home.story.body}</p>

            <ul className="mt-2 grid w-full gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {values.map(({ icon: Icon, title, body, tone }) => (
                <li key={title} className="flex gap-3 rounded-lg bg-surface p-4 shadow-soft sm:flex-col xl:flex-col">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full ${tone}`}>
                    <Icon className="size-5" strokeWidth={2.3} aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-display text-body font-extrabold">{title}</h3>
                    <p className="mt-1 text-body-sm text-fg-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <Button asChild variant="secondary" className="mt-2">
              <Link href="/about">{t.home.story.cta}</Link>
            </Button>
          </div>
        </Container>
      </div>
      <WaveDivider flip className="fill-sora-50" />
    </section>
  );
}

/** Decorative illustration: Moko among round trees. */
function ForestScene() {
  return (
    <div aria-hidden className="relative mx-auto aspect-5/4 w-full max-w-xl overflow-hidden rounded-2xl border-2 border-ink-800 bg-sora-100 shadow-[0_6px_0_var(--color-ink-800)]">
      <div className="absolute top-[10%] right-[12%] size-[16%] rounded-full bg-yuzu-300" />
      <Cloud className="absolute top-[14%] left-[8%] w-[24%] motion-safe:animate-float" />
      <Cloud className="absolute top-[28%] right-[26%] w-[16%] motion-safe:animate-float [animation-delay:-2.5s]" />
      <Sparkle className="absolute top-[8%] left-[44%] size-[5%]" />

      <svg viewBox="0 0 500 400" className="absolute inset-x-0 bottom-0 w-full" preserveAspectRatio="xMidYMax meet">
        <g className="stroke-ink-800" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round">
          <path d="M-10 300 C80 250 160 250 250 285 C340 320 420 260 510 270 V410 H-10 Z" className="fill-matcha-200" />
          {[
            { x: 70, y: 250, r: 52, c: "fill-matcha-400" },
            { x: 150, y: 222, r: 40, c: "fill-matcha-300" },
            { x: 395, y: 232, r: 58, c: "fill-matcha-400" },
            { x: 462, y: 262, r: 36, c: "fill-matcha-300" },
          ].map((t) => (
            <g key={t.x}>
              <path d={`M${t.x} ${t.y + t.r - 10} V${t.y + t.r + 50}`} className="fill-none stroke-momo-800" strokeWidth={12} />
              <circle cx={t.x} cy={t.y} r={t.r} className={t.c} />
              <path d={`M${t.x - t.r * 0.45} ${t.y - t.r * 0.35} q8 -10 18 -8`} className="fill-none stroke-white" strokeWidth={5} />
            </g>
          ))}
          <path d="M-10 340 C100 310 200 320 260 340 C340 365 430 330 510 335 V410 H-10 Z" className="fill-matcha-300" />
          {[
            [110, 352],
            [300, 360],
            [440, 350],
          ].map(([x, y]) => (
            <g key={x} className="stroke-none">
              <circle cx={x} cy={y} r={7} className="fill-sakura-300" />
              <circle cx={x} cy={y} r={3} className="fill-yuzu-400" />
            </g>
          ))}
        </g>
      </svg>

      <Moko mood="happy" className="absolute bottom-[10%] left-1/2 w-[30%] -translate-x-1/2" />
      <div className="absolute bottom-[40%] left-[52%] rounded-lg rounded-bl-xs border-2 border-ink-800 bg-surface px-2.5 py-1 font-display text-caption font-extrabold tracking-normal whitespace-nowrap text-fg-strong sm:px-3 sm:py-1.5 sm:text-body-sm">
        {t.home.story.bubble}
      </div>
    </div>
  );
}
