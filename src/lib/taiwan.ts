import { z } from "zod";
import { t } from "@/lib/i18n";

/** 台灣 22 縣市（依內政部行政區劃順序） */
export const TAIWAN_CITIES = [
  "臺北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "臺中市",
  "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣", "臺南市", "高雄市", "屏東縣",
  "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣",
] as const;

export type TaiwanCity = (typeof TAIWAN_CITIES)[number];

/** 台灣手機：09 開頭共 10 碼，允許使用者輸入 - 或空白，驗證後統一存成 0912345678 */
export const taiwanMobileSchema = z
  .string()
  .trim()
  .min(1, { error: t.validation.phoneRequired })
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^09\d{8}$/, { error: t.validation.phoneInvalid }));

/**
 * 台灣收件地址（對應 DATABASE_SCHEMA addresses 表）。
 * 欄位順序依台灣習慣：郵遞區號 → 縣市 → 鄉鎮市區 → 詳細地址。
 * TODO(Phase 7)：縣市 / 鄉鎮市區連動選單與郵遞區號自動帶入需要完整行政區資料。
 */
export const taiwanAddressSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(1, { error: t.validation.recipientRequired })
    .max(20, { error: t.validation.recipientTooLong }),
  phone: taiwanMobileSchema,
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{3}(\d{2})?$/, { error: t.validation.postalCodeInvalid }),
  city: z.enum(TAIWAN_CITIES, { error: t.validation.cityRequired }),
  district: z.string().trim().min(1, { error: t.validation.districtRequired }),
  addressLine: z
    .string()
    .trim()
    .min(1, { error: t.validation.addressRequired })
    .max(100, { error: t.validation.addressTooLong }),
});

export type TaiwanAddressInput = z.input<typeof taiwanAddressSchema>;
export type TaiwanAddress = z.output<typeof taiwanAddressSchema>;
