import type { LeadSource, LeadStatus } from "@/db/schema";
import type { VisitSource } from "@/lib/visits/source";

export const statusLabel: Record<LeadStatus, string> = {
  new: "Mới",
  contacted: "Đã liên hệ",
  quoted: "Đã báo giá",
  won: "Đã chốt",
  done: "Hoàn thành",
  lost: "Hủy",
};

export const statusClass: Record<LeadStatus, string> = {
  new: "bg-amber-100 text-amber-900",
  contacted: "bg-sky-100 text-sky-900",
  quoted: "bg-violet-100 text-violet-900",
  won: "bg-forest-50 text-forest-700",
  done: "bg-gray-100 text-gray-700",
  lost: "bg-red-50 text-red-800",
};

export const sourceLabel: Record<LeadSource, string> = {
  booking: "Đặt xe online",
  contact: "Form liên hệ",
};

export const vehicleLabel: Record<string, string> = {
  "4-seat": "Xe 4 chỗ",
  "7-seat": "Xe 7 chỗ",
  "16-seat": "Xe 16 chỗ",
  "29-seat": "Xe 29 chỗ",
  "45-seat": "Xe 45 chỗ",
  limousine: "Limousine",
};

const TZ = "Asia/Ho_Chi_Minh";

export const vnd = (n: number | null | undefined) =>
  n == null ? "—" : `${n.toLocaleString("vi-VN")} đ`;

export const dateTime = (d: Date | string) =>
  new Date(d).toLocaleString("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const dateOnly = (d: Date | string) =>
  new Date(d).toLocaleDateString("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });

/** "2026-12-24" → "24/12/2026" without timezone shifts. */
export const isoDay = (s: string | null | undefined) => {
  if (!s) return "—";
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
};

/** tel: and zalo.me want local digits. */
export const phoneDigits = (p: string) => p.replace(/\D/g, "").replace(/^84/, "0");

/** Where a visit or lead came from (src/lib/visits/source.ts). */
export const visitSourceLabel: Record<VisitSource, string> = {
  google_ads: "Quảng cáo Google",
  google: "Google tìm kiếm",
  coccoc: "Cốc Cốc",
  bing: "Bing",
  facebook: "Facebook",
  zalo: "Zalo",
  tiktok: "TikTok",
  youtube: "YouTube",
  ai: "ChatGPT / AI",
  other: "Trang web khác",
  direct: "Gõ thẳng / không rõ",
};
