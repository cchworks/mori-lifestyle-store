/**
 * 商業規則常數。金額格式化請使用 `@/lib/format` 的 formatPrice。
 * 運費 / 免運門檻目前為常數（決策 B6），之後由 DB function 計算。
 */
export const FREE_SHIPPING_THRESHOLD = 1200;
export const DEFAULT_SHIPPING_FEE = 80;

/**
 * 「折」數：售價 / 原價。480/600 → "8"，650/780 → "83"。
 */
export function discountZhe(price: number, compareAt: number): string {
  const pct = Math.round((price / compareAt) * 100);
  return pct % 10 === 0 ? String(pct / 10) : String(pct);
}
