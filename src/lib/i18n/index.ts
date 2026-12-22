import { zhTW, type Messages } from "./zh-TW";

/**
 * Lightweight i18n: a single typed dictionary, no runtime library.
 * Only zh-TW exists today. To add English later, create `en.ts`
 * (`export const en = { ... } satisfies Messages`) and choose by locale here
 * (e.g. from a route segment) — components keep importing `t`.
 */
export const DEFAULT_LOCALE = "zh-TW" as const;
export const HTML_LANG = "zh-Hant-TW";
export const TIME_ZONE = "Asia/Taipei";
export const CURRENCY = "TWD";

export const t: Messages = zhTW;
export type { Messages };
