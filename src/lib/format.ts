import { DEFAULT_LOCALE, TIME_ZONE } from "@/lib/i18n";

/**
 * 台灣格式化工具 — 全站金額、日期一律經過這裡，不要在元件內自行格式化。
 * 金額以「最小貨幣單位整數」儲存（DATABASE_SCHEMA §1）；TWD 不使用小數。
 */

const numberFormat = new Intl.NumberFormat(DEFAULT_LOCALE, { maximumFractionDigits: 0 });

/** 1280 → "NT$ 1,280"（台灣電商慣用寫法：NT$ + 半形空格 + 千分位） */
export function formatPrice(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}NT$ ${numberFormat.format(Math.abs(amount))}`;
}

const dateFormat = new Intl.DateTimeFormat(DEFAULT_LOCALE, {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dateTimeFormat = new Intl.DateTimeFormat(DEFAULT_LOCALE, {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** → "2026/12/21"（Asia/Taipei） */
export function formatDate(value: Date | string | number): string {
  return dateFormat.format(new Date(value));
}

/** → "2026/12/21 14:05"（Asia/Taipei，24 小時制） */
export function formatDateTime(value: Date | string | number): string {
  const parts = Object.fromEntries(dateTimeFormat.formatToParts(new Date(value)).map((p) => [p.type, p.value]));
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`;
}

/** ISO time → "2026-12-21T14:05" for <input type="datetime-local">, in Asia/Taipei. */
export function toTaipeiInputValue(value: Date | string | number): string {
  const parts = Object.fromEntries(dateTimeFormat.formatToParts(new Date(value)).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** "2026-12-21T14:05" (Taipei wall time) → ISO with +08:00; null when empty or malformed. */
export function fromTaipeiInputValue(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+08:00`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

/** 0912345678 → "0912-345-678" */
export function formatMobile(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length === 10 ? `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}` : value;
}
