import { Heart, SakuraFlower, Sparkle } from "@/components/illustrations/decorations";
import { Moko } from "@/components/illustrations/moko";
import { Container } from "@/components/layout/section";
import { NewsletterForm } from "@/features/newsletter/newsletter-form";
import { t } from "@/lib/i18n";

export function Newsletter() {
  return (
    <section aria-labelledby="newsletter-title" className="py-14 md:py-20">
      <Container>
        <div className="relative mx-auto max-w-4xl">
          {/* Moko peeking over the card edge */}
          <Moko mood="happy" className="absolute -top-14 left-1/2 z-10 w-24 -translate-x-1/2 md:-top-16 md:left-auto md:right-14 md:w-28 md:translate-x-0" />

          <div className="scallop-top relative overflow-hidden rounded-b-2xl bg-sakura-100 px-6 pt-14 pb-10 sm:px-10 md:px-14 md:pt-16">
            <Sparkle className="absolute top-12 left-8 size-5" />
            <Heart className="absolute right-10 bottom-8 size-6 rotate-12" />
            <SakuraFlower className="absolute bottom-6 left-[42%] hidden size-9 -rotate-12 md:block" />

            <div className="grid items-center gap-8 md:grid-cols-[1fr_1.15fr]">
              <div className="flex flex-col gap-3 text-center md:text-left">
                <p className="font-display text-body-sm font-extrabold text-sakura-800">
                  <span lang="ja" aria-hidden>
                    {t.home.newsletter.eyebrowJp} ·{" "}
                  </span>
                  {t.home.newsletter.eyebrow}
                </p>
                <h2 id="newsletter-title" className="text-h2 font-extrabold">
                  {t.home.newsletter.title}
                </h2>
                <p className="text-body text-fg-muted">{t.home.newsletter.body}</p>
              </div>
              <NewsletterForm />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
