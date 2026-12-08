import type { Locale } from "@/lib/i18n";

export type QuickPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: "pickup" | "sight" | "province";
  /** Suggested minutes to spend there; -1 = overnight. */
  stay: number;
};

/**
 * One-tap places on the booking map: the usual pick-ups, Đắk Lắk's sights and
 * the inter-province routes on /bang-gia. Coordinates are from OpenStreetMap
 * (Nominatim, checked 2026-12-06). Province names follow the owner's rule: new
 * name, old one in brackets. Stay times are typical visit lengths, editable.
 */
const places: (Omit<QuickPlace, "name"> & { name: Record<Locale, string> })[] = [
  { id: "airport", kind: "pickup", stay: 0, lat: 12.66474, lng: 108.11762, name: { vi: "Sân bay Buôn Ma Thuột", en: "Buon Ma Thuot Airport" } },
  { id: "centre", kind: "pickup", stay: 0, lat: 12.68518, lng: 108.0517, name: { vi: "Trung tâm Buôn Ma Thuột (Quảng trường 10/3)", en: "Buon Ma Thuot centre (10/3 Square)" } },

  { id: "coffee", kind: "sight", stay: 90, lat: 12.69086, lng: 108.04452, name: { vi: "Bảo tàng Thế giới Cà phê", en: "World Coffee Museum" } },
  { id: "museum", kind: "sight", stay: 60, lat: 12.67604, lng: 108.04212, name: { vi: "Bảo tàng Đắk Lắk", en: "Dak Lak Museum" } },
  { id: "baodai", kind: "sight", stay: 45, lat: 12.67455, lng: 108.04212, name: { vi: "Biệt điện Bảo Đại", en: "Bao Dai Palace" } },
  { id: "nhaday", kind: "sight", stay: 45, lat: 12.67695, lng: 108.04654, name: { vi: "Di tích Nhà đày Buôn Ma Thuột", en: "Buon Ma Thuot Prison relic" } },
  { id: "khaidoan", kind: "sight", stay: 30, lat: 12.682, lng: 108.03886, name: { vi: "Chùa Khải Đoan", en: "Khai Doan Pagoda" } },
  { id: "akodhong", kind: "sight", stay: 60, lat: 12.69647, lng: 108.04913, name: { vi: "Buôn Akõ Dhông", en: "Ako Dhong village" } },
  { id: "trungnguyen", kind: "sight", stay: 60, lat: 12.70115, lng: 108.06101, name: { vi: "Làng cà phê Trung Nguyên", en: "Trung Nguyen Coffee Village" } },
  { id: "draynur", kind: "sight", stay: 120, lat: 12.54053, lng: 107.8904, name: { vi: "Thác Dray Nur", en: "Dray Nur Waterfall" } },
  { id: "gialong", kind: "sight", stay: 90, lat: 12.52833, lng: 107.91482, name: { vi: "Thác Gia Long", en: "Gia Long Waterfall" } },
  { id: "buondon", kind: "sight", stay: 180, lat: 12.89232, lng: 107.7851, name: { vi: "Khu du lịch Buôn Đôn", en: "Buon Don tourist area" } },
  { id: "yokdon", kind: "sight", stay: 180, lat: 12.96709, lng: 107.65616, name: { vi: "Vườn quốc gia Yok Đôn", en: "Yok Don National Park" } },
  { id: "lak", kind: "sight", stay: 180, lat: 12.42321, lng: 108.17762, name: { vi: "Hồ Lắk", en: "Lak Lake" } },

  { id: "pleiku", kind: "province", stay: 0, lat: 13.97698, lng: 108.00163, name: { vi: "Pleiku, Gia Lai", en: "Pleiku, Gia Lai" } },
  { id: "gianghia", kind: "province", stay: 0, lat: 12.00232, lng: 107.68329, name: { vi: "Gia Nghĩa, Lâm Đồng (trước là Đắk Nông)", en: "Gia Nghia, Lam Dong (formerly Dak Nong)" } },
  { id: "nhatrang", kind: "province", stay: 0, lat: 12.24848, lng: 109.18429, name: { vi: "Nha Trang", en: "Nha Trang" } },
  { id: "dalat", kind: "province", stay: 0, lat: 11.94024, lng: 108.43758, name: { vi: "Đà Lạt", en: "Da Lat" } },
];

export function quickPlaces(locale: Locale): QuickPlace[] {
  return places.map(({ name, ...rest }) => ({ ...rest, name: name[locale] }));
}
