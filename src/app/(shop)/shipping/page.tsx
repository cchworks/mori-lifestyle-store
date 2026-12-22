import type { Metadata } from "next";
import { InfoPage } from "@/features/info/components/info-page";
import { t } from "@/lib/i18n";

const c = t.info.shipping;

export const metadata: Metadata = {
  title: c.metaTitle,
  description: c.description,
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  return <InfoPage eyebrow={{ jp: c.eyebrowJp, label: c.eyebrow, tone: "sora" }} title={c.title} sections={c.sections} />;
}
