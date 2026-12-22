import { Container, SectionHeading } from "@/components/layout/section";
import { t } from "@/lib/i18n";

export interface InfoSection {
  id?: string;
  title: string;
  body?: readonly string[];
  list?: readonly string[];
}

interface InfoPageProps {
  eyebrow: { jp: string; label: string; tone?: "sakura" | "matcha" | "sora" | "yuzu" | "fuji" };
  title: string;
  sections?: readonly InfoSection[];
  faq?: readonly { q: string; a: string }[];
}

/** Static storefront page (brand story, shipping, FAQ, privacy): readable measure, one h1, h2 per section. */
export function InfoPage({ eyebrow, title, sections = [], faq }: InfoPageProps) {
  return (
    <Container className="flex flex-col gap-8 py-10 md:py-14">
      <SectionHeading as="h1" eyebrow={eyebrow} title={title} />
      <div className="flex max-w-3xl flex-col gap-6">
        {sections.map((s) => (
          <section key={s.title} id={s.id} aria-labelledby={`${s.id ?? s.title}-h`} className="flex scroll-mt-28 flex-col gap-3 rounded-xl bg-surface p-5 shadow-soft sm:p-6">
            <h2 id={`${s.id ?? s.title}-h`} className="font-display text-body-lg font-extrabold text-fg-strong">
              {s.title}
            </h2>
            {s.body?.map((p) => (
              <p key={p} className="leading-relaxed text-fg">
                {p}
              </p>
            ))}
            {s.list && (
              <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed text-fg marker:text-sakura-500">
                {s.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        {faq && (
          <div className="flex flex-col gap-3">
            {faq.map((item) => (
              <details key={item.q} className="group rounded-xl bg-surface shadow-soft open:pb-1">
                <summary className="cursor-pointer list-none rounded-xl px-5 py-4 font-display font-extrabold text-fg-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-6 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {item.q}
                    <span aria-hidden className="text-sakura-600 transition-transform group-open:rotate-45">
                      ＋
                    </span>
                  </span>
                </summary>
                <p className="px-5 pb-4 leading-relaxed text-fg sm:px-6">{item.a}</p>
              </details>
            ))}
          </div>
        )}
        <p className="rounded-lg bg-yuzu-100 px-4 py-3 text-body-sm text-yuzu-800">{t.info.demoNote}</p>
      </div>
    </Container>
  );
}
