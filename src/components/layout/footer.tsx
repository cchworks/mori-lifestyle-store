import Link from "next/link";
import { LeafMark, SakuraFlower, Sparkle, WaveDivider } from "@/components/illustrations/decorations";
import { Moko } from "@/components/illustrations/moko";
import type { CategoryRow } from "@/features/catalog/types";
import { t } from "@/lib/i18n";
import { site } from "@/lib/site";
import { Logo } from "./logo";

const columns = (categories: readonly Pick<CategoryRow, "slug" | "name">[]) => [
  {
    title: t.footer.columns.shop,
    links: categories.map((c) => ({ label: c.name, href: `/categories/${c.slug}` })),
  },
  {
    title: t.footer.columns.help,
    links: [
      { label: t.footer.help.shipping, href: "/shipping" },
      { label: t.footer.help.returns, href: "/shipping#returns" },
      { label: t.footer.help.faq, href: "/faq" },
      { label: t.footer.help.orders, href: "/account/orders" },
    ],
  },
  {
    title: t.footer.columns.about,
    links: [
      { label: t.footer.about.story, href: "/about" },
      { label: t.footer.about.privacy, href: "/privacy" },
      { label: "Instagram", href: "https://instagram.com" },
      { label: "Pinterest", href: "https://pinterest.com" },
    ],
  },
];

export function Footer({ categories }: { categories: readonly Pick<CategoryRow, "slug" | "name">[] }) {
  return (
    <footer className="relative mt-auto">
      <WaveDivider className="fill-matcha-100" />
      <div className="relative overflow-hidden bg-matcha-100 text-matcha-900">
        <Sparkle className="absolute top-10 right-[12%] size-4 fill-yuzu-400" />
        <SakuraFlower className="absolute bottom-24 left-[6%] hidden size-10 rotate-12 md:block" />

        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 pt-10 pb-8 md:grid-cols-[1.3fr_2fr] md:pt-14">
          <div className="flex flex-col items-start gap-4">
            <Logo />
            <p className="max-w-xs text-body-sm text-matcha-900">{site.description}</p>
            <div className="flex items-end gap-2">
              <Moko mood="wave" className="w-16" />
              <p className="mb-3 rounded-lg rounded-bl-xs bg-surface px-3 py-2 font-display text-body-sm font-bold text-fg-strong shadow-soft">
                {t.footer.goodbye}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns(categories).map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="mb-3 flex items-center gap-1.5 font-display text-body font-extrabold text-matcha-900">
                  <LeafMark className="size-4" />
                  {col.title}
                </h2>
                <ul className="flex flex-col gap-2">
                  {col.links.map((l) => {
                    const external = l.href.startsWith("http");
                    return (
                      <li key={l.label}>
                        <Link
                          href={l.href}
                          {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                          className="text-body-sm text-matcha-900 underline-offset-4 hover:text-ink-900 hover:underline"
                        >
                          {l.label}
                          {external && <span className="sr-only">{t.common.opensInNewTab}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="border-t-2 border-dashed border-matcha-300">
          <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-2 px-5 py-5 text-caption text-matcha-900 sm:flex-row">
            <p className="text-center sm:text-left">{t.footer.copyright(2026)}</p>
            <p className="shrink-0 font-display font-bold tracking-normal">
              <span lang="en">{site.tagline}</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
