import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC, Nunito } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { resolveSiteUrl } from "@/lib/env";
import { HTML_LANG, t } from "@/lib/i18n";
import "./globals.css";

/**
 * Noto Sans TC：全站主要字體（中文 + 內文）。Google 以 unicode-range 切片提供，
 * next/font 會自架所有切片，瀏覽器只下載頁面實際用到的字。
 */
const notoTC = Noto_Sans_TC({
  variable: "--font-noto-tc",
  weight: ["400", "500", "700", "900"],
  subsets: ["latin"],
  display: "swap",
});

/**
 * Nunito：只負責標題中的英數字（品牌 MORI、價格數字、英文標語），保留圓潤的品牌感。
 * 刻意選擇「不含 CJK 字形」的字體：若改用 M PLUS Rounded 1c 等日文字體，
 * 標題中的中文會混入日文字形（如「黃」「選」寫法不同），與 Noto Sans TC 不一致。
 */
const rounded = Nunito({
  variable: "--font-rounded",
  weight: ["700", "800", "900"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: {
    default: `${t.brand.fullName}｜日系生活選物`,
    template: `%s｜${t.brand.name}`,
  },
  description: t.brand.description,
  openGraph: {
    type: "website",
    locale: "zh_TW",
    siteName: t.brand.fullName,
    title: `${t.brand.fullName}｜${t.brand.taglineZh}`,
    description: t.brand.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#fffcf7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={HTML_LANG} className={`${notoTC.variable} ${rounded.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
