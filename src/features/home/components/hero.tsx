import { Gift, RotateCcw, Truck } from "lucide-react";
import Link from "next/link";
import { Cloud, Heart, SakuraFlower, Sparkle } from "@/components/illustrations/decorations";
import { Moko } from "@/components/illustrations/moko";
import { Container, Highlight } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { ProductMedia } from "@/features/catalog/components/product-media";
import type { ProductSummary } from "@/features/catalog/types";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const perkIcons = [Truck, Gift, RotateCcw];
const perks = t.home.hero.perks.map((label, i) => ({ icon: perkIcons[i], label }));

type StickerProduct = Pick<ProductSummary, "tint" | "art">;

const stickers: { product: StickerProduct; className: string; delay: string }[] = [
  {
    product: { tint: "sora", art: { kind: "mug", tone: "sakura", accent: "matcha" } },
    className: "left-[2%] top-[8%] w-[30%] -rotate-6",
    delay: "0s",
  },
  {
    product: { tint: "yuzu", art: { kind: "candle", tone: "matcha", accent: "yuzu" } },
    className: "right-[1%] top-[16%] w-[27%] rotate-6",
    delay: "-1.6s",
  },
  {
    product: { tint: "fuji", art: { kind: "notebook", tone: "fuji", accent: "sakura" } },
    className: "right-[8%] bottom-[2%] w-[28%] -rotate-3",
    delay: "-3.1s",
  },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div aria-hidden className="bg-dots absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <Container className="relative grid items-center gap-10 pt-8 pb-14 md:pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pt-16 lg:pb-20">
        {/* Copy */}
        <div className="relative z-10 flex flex-col items-start gap-6">
          <p className="inline-flex -rotate-2 items-center gap-2 rounded-full border-2 border-ink-800 bg-surface px-3.5 py-1.5 font-display text-body-sm font-extrabold shadow-sticker">
            <span className="grid size-5 place-items-center rounded-full bg-sora-200 text-[0.7rem]" aria-hidden>
              ❄
            </span>
            {t.home.hero.collectionBadge}
            <span lang="ja" className="rounded-full bg-sakura-100 px-2 text-caption text-sakura-800">
              {t.home.hero.collectionBadgeJp}
            </span>
          </p>

          <h1 id="hero-title" className="flex flex-col gap-3">
            <span lang="en" className="text-display font-extrabold">
              Little things,
              <br />
              better <Highlight className="stroke-sakura-400">days.</Highlight>
            </span>
            <span className="font-display text-h3 font-bold text-fg">{t.brand.taglineZh}</span>
          </h1>

          <p className="max-w-md text-body-lg text-fg-muted">{t.home.hero.body}</p>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
            <Button asChild size="lg">
              <Link href="/products?sort=newest">{t.home.hero.primaryCta}</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/categories/healing-goods">{t.home.hero.secondaryCta}</Link>
            </Button>
          </div>

          <ul className="mt-2 grid w-full gap-x-6 gap-y-2.5 sm:flex sm:flex-wrap">
            {perks.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-body-sm font-semibold text-fg">
                <span className="grid size-7 place-items-center rounded-full bg-matcha-100 text-matcha-800">
                  <Icon className="size-4" strokeWidth={2.4} aria-hidden />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* Illustration — purely decorative */}
        <div aria-hidden className="relative mx-auto aspect-square w-full max-w-[min(92vw,540px)]">
          <div className="absolute inset-[9%] rounded-[46%_54%_42%_58%/52%_44%_56%_48%] bg-sakura-200" />
          <div className="absolute inset-[18%] rounded-[56%_44%_52%_48%/44%_56%_44%_56%] bg-sakura-100" />
          <Cloud className="absolute top-[3%] left-[34%] w-[22%] motion-safe:animate-float [animation-delay:-2s]" />
          <Cloud className="absolute bottom-[14%] left-[-2%] w-[18%] motion-safe:animate-float" />
          <Sparkle className="absolute top-[30%] left-[14%] size-[5%]" />
          <Sparkle className="absolute top-[6%] right-[30%] size-[4%] fill-sora-300" />
          <Sparkle className="absolute right-[4%] bottom-[34%] size-[4.5%] fill-sakura-400" />
          <SakuraFlower className="absolute bottom-[8%] left-[30%] size-[9%] rotate-12" />
          <Heart className="absolute top-[44%] right-[30%] size-[5%] rotate-12" />

          <Moko mood="wave" className="absolute top-1/2 left-1/2 w-[46%] -translate-x-1/2 -translate-y-[42%]" />

          {stickers.map((s, i) => (
            <div key={i} className={cn("absolute", s.className)}>
              <div className="motion-safe:animate-float" style={{ animationDelay: s.delay }}>
                <div className="rounded-lg border-2 border-ink-800 bg-surface p-1.5 shadow-[0_4px_0_var(--color-ink-800)]">
                  <ProductMedia product={s.product} radius="md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
