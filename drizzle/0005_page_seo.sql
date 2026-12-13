CREATE TABLE "page_seo" (
	"path" text PRIMARY KEY NOT NULL,
	"kind" text DEFAULT 'service' NOT NULL,
	"focus_keyword" text DEFAULT '' NOT NULL,
	"seo_title" text DEFAULT '' NOT NULL,
	"meta_description" text DEFAULT '' NOT NULL,
	"suggested_title" text DEFAULT '' NOT NULL,
	"suggested_description" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "page_seo" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Starting values: each page's purpose and focus keyword, and drafted titles and
-- descriptions for pages whose current ones are too long or miss the keyword.
-- Drafts are only offered in /admin/seo; the site changes when one is applied.
INSERT INTO "page_seo" ("path", "kind", "focus_keyword", "suggested_title", "suggested_description") VALUES
	('/', 'service', 'thuê xe du lịch Buôn Ma Thuột, thuê xe có tài xế, xe 4 đến 45 chỗ', '', ''),
	('/bang-gia', 'service', 'bảng giá thuê xe du lịch Buôn Ma Thuột', 'Bảng giá thuê xe du lịch Buôn Ma Thuột | Đại Dương Ban Mê', ''),
	('/dat-xe', 'utility', 'đặt xe online', '', 'Đặt xe online có tài xế tại Buôn Ma Thuột: chọn ngày, chọn điểm đến trên bản đồ và xem giá ước tính cho xe 4–45 chỗ. Nhân viên gọi lại chốt giá.'),
	('/gioi-thieu', 'utility', 'DVDL Đại Dương Ban Mê', 'DVDL Đại Dương Ban Mê – Thuê xe có tài xế tại Buôn Ma Thuột', 'DVDL Đại Dương Ban Mê: thuê xe 4–45 chỗ có tài xế, tour Tây Nguyên và đưa đón sân bay tại Buôn Ma Thuột, Đắk Lắk từ năm 2018.'),
	('/lien-he', 'utility', '', '', ''),
	('/tin-tuc', 'utility', 'cẩm nang du lịch Đắk Lắk', 'Cẩm nang du lịch Đắk Lắk & tin tức | Đại Dương Ban Mê', 'Cẩm nang du lịch Đắk Lắk và Buôn Ma Thuột: điểm đến, món ngon, lịch trình và kinh nghiệm thuê xe có tài xế từ DVDL Đại Dương Ban Mê.'),
	('/thue-xe', 'service', 'dịch vụ thuê xe Buôn Ma Thuột, thuê xe có tài xế', '', 'Dịch vụ thuê xe Buôn Ma Thuột có tài xế: xe 4, 7, 16, 29, 45 chỗ và limousine đời mới, giá minh bạch, đã gồm xăng. Đặt xe 24/7: 0941 437 070.'),
	('/tour-dak-lak', 'service', 'tour Đắk Lắk xe riêng', 'Tour Đắk Lắk xe riêng từ 1.100.000đ/xe | Đại Dương Ban Mê', 'Tour Đắk Lắk xe riêng có tài xế từ 1.100.000đ/xe/ngày. 3 lịch trình Tây Nguyên: văn hóa 1 ngày, phiêu lưu 2N1Đ, trọn vẹn 3N2Đ. Không phụ thu ẩn.'),
	('/thue-xe/du-lich-dak-lak', 'service', 'thuê xe du lịch Đắk Lắk, Buôn Đôn, Hồ Lắk, Dray Nur', 'Thuê xe du lịch Đắk Lắk: Buôn Đôn, Hồ Lắk | Đại Dương Ban Mê', ''),
	('/thue-xe/du-lich-tay-nguyen', 'service', 'thuê xe du lịch Tây Nguyên, Pleiku, Đà Lạt', 'Thuê xe du lịch Tây Nguyên có tài xế | Đại Dương Ban Mê', ''),
	('/thue-xe/don-san-bay-buon-ma-thuot', 'service', 'đón sân bay Buôn Ma Thuột, xe đưa đón sân bay', 'Đón sân bay Buôn Ma Thuột từ 200.000đ | Đại Dương Ban Mê', ''),
	('/thue-xe/doanh-nghiep', 'service', 'thuê xe doanh nghiệp Đắk Lắk, hóa đơn VAT', 'Thuê xe doanh nghiệp Đắk Lắk, xuất VAT | Đại Dương Ban Mê', 'Thuê xe doanh nghiệp Đắk Lắk có tài xế: hợp đồng tháng, quý, năm, xuất hóa đơn VAT, chuyển khoản. Đưa đón nhân viên, hội nghị, khách đối tác.'),
	('/thue-xe/thue-xe-4-cho', 'service', 'thuê xe 4 chỗ Buôn Ma Thuột', 'Thuê xe 4 chỗ Buôn Ma Thuột từ 900.000đ | Đại Dương Ban Mê', 'Thuê xe 4 chỗ Buôn Ma Thuột có tài xế từ 900.000đ/ngày, đã gồm xăng. Vios, City, Mazda 2 đời mới cho 1–3 khách: đón sân bay, city tour, đi Buôn Đôn.'),
	('/thue-xe/thue-xe-7-cho', 'service', 'thuê xe 7 chỗ Buôn Ma Thuột', 'Thuê xe 7 chỗ Buôn Ma Thuột từ 1.100.000đ | Đại Dương Ban Mê', 'Thuê xe 7 chỗ Buôn Ma Thuột có tài xế từ 1.100.000đ/ngày. Innova, Fortuner, Xpander cho nhóm 4–7 người, tài xế rành đường Tây Nguyên, đi tour, liên tỉnh.'),
	('/thue-xe/thue-xe-16-cho', 'service', 'thuê xe 16 chỗ Buôn Ma Thuột', 'Thuê xe 16 chỗ Buôn Ma Thuột từ 1.300.000đ | Đại Dương Ban Mê', ''),
	('/thue-xe/thue-xe-29-cho', 'service', 'thuê xe 29 chỗ Buôn Ma Thuột', 'Thuê xe 29 chỗ Buôn Ma Thuột từ 2.500.000đ | Đại Dương Ban Mê', ''),
	('/thue-xe/thue-xe-45-cho', 'service', 'thuê xe 45 chỗ Buôn Ma Thuột', 'Thuê xe 45 chỗ Buôn Ma Thuột từ 3.500.000đ | Đại Dương Ban Mê', ''),
	('/thue-xe/thue-xe-limousine', 'service', 'thuê xe limousine Buôn Ma Thuột', 'Thuê xe limousine Buôn Ma Thuột | DVDL Đại Dương Ban Mê', ''),
	('/chinh-sach-bao-mat', 'legal', '', '', ''),
	('/chinh-sach-van-chuyen', 'legal', '', '', 'Chính sách vận chuyển của DVDL Đại Dương Ban Mê: quy định đặt xe, hủy chuyến, hoàn tiền, bồi thường và trách nhiệm của các bên khi thuê xe có tài xế.'),
	('/en', 'service', 'car rental Dak Lak, car with driver, Buon Ma Thuot', 'Car Rental Dak Lak, 4–45 Seats With Driver | Dai Duong Ban Me', ''),
	('/en/pricing', 'service', 'car rental price list Dak Lak', 'Car Rental Price List, Dak Lak 2026 | Dai Duong Ban Me', 'Car rental price list for Dak Lak: 4 to 45-seat vehicles with a driver in Buon Ma Thuot, fuel included. Per-kilometre and per-day rates, airport transfers.'),
	('/en/booking', 'utility', 'book a car online', 'Book a Car Online, Instant Estimate | Dai Duong Ban Me', 'Book a car online with a driver in Buon Ma Thuot: pick dates, choose stops on the map and see an instant estimate for 4–45 seats. We call back to confirm.'),
	('/en/about', 'utility', 'DVDL Dai Duong Ban Me', 'DVDL Dai Duong Ban Me – Car Rental With Driver, Buon Ma Thuot', ''),
	('/en/contact', 'utility', '', '', ''),
	('/en/news', 'utility', 'Dak Lak travel guides', 'Dak Lak Travel Guides & Car Rental Tips | Dai Duong Ban Me', 'Dak Lak travel guides: places to see around Buon Ma Thuot, local food, itineraries and car rental tips from DVDL Dai Duong Ban Me. Articles are in Vietnamese.'),
	('/en/car-rental', 'service', 'car rental service Buon Ma Thuot', '', 'Car rental service in Buon Ma Thuot with a driver: 4, 7, 16, 29 and 45-seat vehicles or a limousine. Late-model cars, English-friendly drivers, clear prices.'),
	('/en/dak-lak-tours', 'service', 'Dak Lak private tours', 'Dak Lak Private Tours From 1,100,000₫ | Dai Duong Ban Me', 'Dak Lak private tours with your own car and driver from 1,100,000₫ per vehicle a day: 1-day culture, 2D1N adventure or 3D2N complete. No hidden extras.'),
	('/en/car-rental/dak-lak-travel', 'service', 'Dak Lak tourist car rental', 'Dak Lak Tourist Car Rental With Driver | Dai Duong Ban Me', 'Dak Lak tourist car rental with a driver: 4–45 seat vehicles and limousines to Buon Don, Lak Lake and Dray Nur Waterfall. From 13,000₫/km.'),
	('/en/car-rental/central-highlands', 'service', 'Central Highlands car rental with driver, Pleiku, Da Lat', 'Central Highlands Car Rental With Driver | Dai Duong Ban Me', ''),
	('/en/car-rental/airport-transfer', 'service', 'Buon Ma Thuot airport transfer', 'Buon Ma Thuot Airport Transfer, 24/7 | Dai Duong Ban Me', 'Buon Ma Thuot airport transfer with a driver at fixed prices: city centre from 200,000 VND, Buon Don, Ea Kar, Gia Nghia, Pleiku. 4–45 seats, 24/7.'),
	('/en/car-rental/corporate', 'service', 'corporate car rental Dak Lak, VAT invoices', 'Corporate Car Rental Dak Lak, VAT Invoices | Dai Duong Ban Me', 'Corporate car rental in Dak Lak with a driver: monthly, quarterly or annual contracts, VAT invoices, bank transfer. Staff shuttles, conferences, partners.'),
	('/en/car-rental/car-rental-4-seat', 'service', '4-seat car rental Buon Ma Thuot', '4-Seat Car Rental in Buon Ma Thuot | DVDL Dai Duong Ban Me', '4-seat car rental in Buon Ma Thuot with a driver from 900,000 VND a day, fuel included. Late-model Vios, City or Mazda 2 for 1–3 people: airport, city tours.'),
	('/en/car-rental/car-rental-7-seat', 'service', '7-seat car rental Buon Ma Thuot', '7-Seat Car Rental in Buon Ma Thuot | DVDL Dai Duong Ban Me', '7-seat car rental in Buon Ma Thuot with a driver from 1,100,000 VND a day. Innova, Fortuner or Xpander for 4–7 people, for local tours and long routes.'),
	('/en/car-rental/car-rental-16-seat', 'service', '16-seat car rental Buon Ma Thuot', '16-Seat Car Rental in Buon Ma Thuot | DVDL Dai Duong Ban Me', '16-seat car rental in Buon Ma Thuot with a driver from 1,300,000 VND a day for groups of 10–16. Air-conditioned Transit or Solati for tours and weddings.'),
	('/en/car-rental/car-rental-29-seat', 'service', '29-seat car rental Buon Ma Thuot', '29-Seat Car Rental in Buon Ma Thuot | DVDL Dai Duong Ban Me', '29-seat car rental in Buon Ma Thuot from 2,500,000 VND a day for groups of 20–29. Hyundai County with reclining seats, for Buon Don, Pleiku and Da Lat.'),
	('/en/car-rental/car-rental-45-seat', 'service', '45-seat car rental Buon Ma Thuot', '45-Seat Car Rental in Buon Ma Thuot | DVDL Dai Duong Ban Me', '45-seat car rental in Buon Ma Thuot from 3,500,000 VND a day for groups of 30–45. Universe or Aero Space with wifi and a microphone, for company trips.'),
	('/en/car-rental/car-rental-limousine', 'service', 'limousine car rental Buon Ma Thuot', 'Limousine Car Rental in Buon Ma Thuot | DVDL Dai Duong Ban Me', 'Limousine car rental in Buon Ma Thuot with a driver from 1,800,000 VND a day for 9–11 guests. Dcar or Skybus with massage seats, airport runs, premium tours.'),
	('/en/privacy-policy', 'legal', '', '', ''),
	('/en/booking-policy', 'legal', '', '', '')
ON CONFLICT ("path") DO NOTHING;
