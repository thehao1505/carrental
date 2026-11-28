import type { Locale } from "@/lib/i18n/config";

/**
 * The line under every price table saying prices move a little (owner's
 * request, 2026-11-28). One copy, so every page says it the same way.
 */
export const priceVaries: Record<Locale, string> = {
  vi: "Giá tham khảo, có thể tăng giảm nhẹ tùy thời điểm (cuối tuần, lễ Tết, mùa cao điểm), điểm đón trả và số điểm dừng. Gọi 0941 437 070 để nhận giá chính xác.",
  en: "Indicative prices that can move slightly with the date (weekends, Tet, peak season), pick-up and drop-off points and the number of stops. Call +84 941 437 070 for an exact price.",
};
