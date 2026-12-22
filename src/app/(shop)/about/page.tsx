import type { Metadata } from "next";
import { InfoPage } from "@/features/info/components/info-page";
import { t } from "@/lib/i18n";

const c = t.info.about;

export const metadata: Metadata = {
  title: c.metaTitle,
  description: c.description,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return <InfoPage eyebrow={{ jp: c.eyebrowJp, label: c.eyebrow, tone: "matcha" }} title={c.title} sections={c.sections} />;
}
