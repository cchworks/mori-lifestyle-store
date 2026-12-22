import type { Metadata } from "next";
import { InfoPage } from "@/features/info/components/info-page";
import { t } from "@/lib/i18n";

const c = t.info.privacy;

export const metadata: Metadata = {
  title: c.metaTitle,
  description: c.description,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <InfoPage eyebrow={{ jp: c.eyebrowJp, label: c.eyebrow, tone: "fuji" }} title={c.title} sections={c.sections} />;
}
