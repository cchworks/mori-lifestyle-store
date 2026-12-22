import Link from "next/link";
import { CategoryIcon } from "@/components/illustrations/category-icons";
import { Container, Highlight, SectionHeading } from "@/components/layout/section";
import { tintBg } from "@/features/catalog/components/product-media";
import type { Category } from "@/features/catalog/types";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function CategorySection({ categories }: { categories: Category[] }) {
  return (
    <section aria-labelledby="categories-title" className="py-12 md:py-16">
      <Container className="flex flex-col gap-8">
        <SectionHeading
          id="categories-title"
          eyebrow={{ jp: t.home.categories.eyebrowJp, label: t.home.categories.eyebrow, tone: "yuzu" }}
          title={
            <>
              {t.home.categories.titleBefore}
              <Highlight className="stroke-yuzu-400">{t.home.categories.titleHighlight}</Highlight>
            </>
          }
          action={{ label: t.home.categories.action, href: "/products" }}
        />

        {/* Mobile: swipeable row (scroll-snap). Desktop: 4 → 8 column grid. */}
        <ul className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-8">
          {categories.map((c) => (
            <li key={c.slug} className="relative w-[34%] shrink-0 snap-start sm:w-auto">
              <Link
                href={`/categories/${c.slug}`}
                className={cn(
                  "group flex h-full flex-col items-center gap-2 rounded-xl px-2 pt-4 pb-4 text-center",
                  "transition-[translate,box-shadow] duration-300 ease-soft hover:-translate-y-1 hover:shadow-lift",
                  tintBg[c.tint],
                )}
              >
                <span className="grid aspect-square w-[78%] max-w-24 place-items-center rounded-full bg-surface shadow-soft">
                  <CategoryIcon name={c.icon} className="w-[70%] transition-transform duration-300 ease-bounce group-hover:scale-110 group-hover:-rotate-6" />
                </span>
                <span className="font-display text-body-sm leading-tight font-extrabold text-fg-strong">{c.name}</span>
                <span className="flex flex-col text-caption text-fg-muted sm:flex-row sm:gap-1">
                  <span lang="ja" aria-hidden className="whitespace-nowrap">
                    {c.jp}
                    <span className="hidden sm:inline"> ·</span>
                  </span>
                  <span className="whitespace-nowrap">{t.home.categories.productCount(c.productCount)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
