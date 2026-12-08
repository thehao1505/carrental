import { generateBreadcrumb } from "@/lib/schema";
import { siteUrl, url, type Locale } from "@/lib/i18n";
import type { PageSeo } from "../page-seo";

const viUrl = url("booking", "vi") as string;
const enUrl = url("booking", "en") as string;

export const bookingSeo: Record<Locale, PageSeo> = {
  vi: {
    title: "Đặt Xe Online, Xem Giá Ước Tính Ngay",
    description:
      "Đặt xe du lịch Buôn Ma Thuột online: chọn ngày, chọn điểm đến trên bản đồ, xem giá ước tính cho xe 4–45 chỗ có tài xế. Nhân viên gọi lại chốt giá. Hotline 0941 437 070.",
    keywords: [
      "đặt xe Buôn Ma Thuột",
      "đặt xe online Đắk Lắk",
      "báo giá thuê xe Buôn Ma Thuột",
      "tính giá thuê xe du lịch",
    ],
    og: {
      title: "Đặt Xe Online | DVDL Đại Dương Ban Mê",
      description:
        "Chọn ngày, chọn điểm đến trên bản đồ và xem giá ước tính thuê xe có tài xế tại Buôn Ma Thuột.",
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Đặt xe DVDL Đại Dương Ban Mê" }],
    },
    schemas: [
      generateBreadcrumb([
        { name: "Trang chủ", url: siteUrl },
        { name: "Đặt xe", url: viUrl },
      ]),
    ],
  },
  en: {
    title: "Book a Car Online with an Instant Estimate",
    description:
      "Book a car with driver in Buon Ma Thuot online: pick dates, choose stops on the map and see an estimated price for 4–45 seat vehicles. We call back to confirm.",
    og: {
      title: "Book a Car Online | DVDL Dai Duong Ban Me",
      description:
        "Pick dates, choose stops on the map and see an estimated price for a car with driver in Buon Ma Thuot.",
    },
    schemas: [
      generateBreadcrumb([
        { name: "Home", url: `${siteUrl}/en` },
        { name: "Book a car", url: enUrl },
      ]),
    ],
  },
};
