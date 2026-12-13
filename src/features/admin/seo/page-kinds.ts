import type { PageKind } from "@/db/schema";

export const PAGE_KIND_LABEL: Record<PageKind, string> = {
  service: "Trang dịch vụ",
  utility: "Trang chức năng",
  legal: "Trang chính sách",
};

/** What each kind means for scoring, shown next to the choice in the editor. */
export const PAGE_KIND_HINT: Record<PageKind, string> = {
  service: "Bán dịch vụ, cần lên Google theo từ khóa. Phải có từ khóa chính, nên từ 300 chữ.",
  utility: "Đặt xe, liên hệ, giới thiệu, danh mục tin. Từ khóa không bắt buộc, nên từ 150 chữ.",
  legal: "Chính sách, điều khoản. Không chấm từ khóa, nên từ 150 chữ.",
};
