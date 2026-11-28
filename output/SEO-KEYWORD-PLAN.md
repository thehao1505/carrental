# Kế hoạch SEO từ khoá "thuê xe du lịch" — dvdldaiduong.com

**Ngày lập:** 2026-11-26
**Dữ liệu:** quét 52 URL trong sitemap trên site live, đối chiếu với source code.
**Tài liệu liên quan:** [ACTION-PLAN.md](./ACTION-PLAN.md), [FULL-AUDIT-REPORT.md](./FULL-AUDIT-REPORT.md), [TODO.md](./TODO.md)

---

## 1. Mục tiêu

Lên trang 1 Google, và được Gemini / AI Overviews trích dẫn, cho nhóm từ khoá:

| Từ khoá chính | Hiện trạng |
|---|---|
| thuê xe du lịch Buôn Ma Thuột | **Chưa trang nào nhắm.** Chỉ xuất hiện 1 lần trong H2 của một bài blog |
| thuê xe du lịch Đắk Lắk | Có trang nhắm (`/thue-xe/du-lich-dak-lak`), nhưng trang chủ đang tranh cùng từ khoá |
| thuê xe du lịch Tây Nguyên | **Chưa có trang.** Không xuất hiện nguyên cụm ở đâu trên site |

Từ khoá phụ: thuê xe Buôn Ma Thuột, thuê xe có tài xế Buôn Ma Thuột, thuê xe 4/7/16/29/45 chỗ Buôn Ma Thuột, thuê xe limousine Buôn Ma Thuột, bảng giá thuê xe du lịch Đắk Lắk, thuê xe đi Buôn Đôn / Hồ Lắk / Dray Nur.

**Phần kỹ thuật đã tốt, không cần làm lại:** sitemap có đủ 52 URL, robots.txt mở, canonical đúng, mọi trang trả về 200, đã có schema FAQ, Service và Breadcrumb trên phần lớn trang.

---

## 2. Bản đồ từ khoá: mỗi trang nhắm một ý định tìm kiếm

| Trang | Từ khoá chính | Từ khoá phụ | Thay đổi |
|---|---|---|---|
| `/` Trang chủ | **thuê xe du lịch Buôn Ma Thuột** | thuê xe du lịch BMT, thuê xe có tài xế Buôn Ma Thuột | Đổi title, H1 và mô tả |
| `/thue-xe` | **thuê xe Buôn Ma Thuột** | cho thuê xe có tài xế BMT, thuê xe 4–45 chỗ | Trang tổng hợp đội xe, chỉ chỉnh title |
| `/thue-xe/du-lich-dak-lak` | **thuê xe du lịch Đắk Lắk** | thuê xe đi Buôn Đôn, Hồ Lắk, Dray Nur | Giữ nguyên, bổ sung thêm |
| `/thue-xe/du-lich-tay-nguyen` *(mới)* | **thuê xe du lịch Tây Nguyên** | thuê xe Buôn Ma Thuột đi Pleiku / Măng Đen / Đà Lạt / Nha Trang | Tạo trang mới |
| `/bang-gia` | **bảng giá thuê xe du lịch Buôn Ma Thuột** | giá thuê xe 7 chỗ / 16 chỗ … Đắk Lắk | Thêm địa danh vào title |
| `/thue-xe/thue-xe-{n}-cho` | **thuê xe {n} chỗ Buôn Ma Thuột** | thuê xe {n} chỗ du lịch Đắk Lắk | Sửa mẫu title và mô tả |
| `/tour-dak-lak` | **tour Đắk Lắk xe riêng** | tour Tây Nguyên, tour Buôn Ma Thuột | Giữ nguyên |
| Blog | Từ khoá thông tin (kinh nghiệm, địa điểm, ẩm thực) | — | Mỗi bài dẫn link về đúng trang dịch vụ |

Nguyên tắc:
- Không có 2 trang cùng nhắm một từ khoá chính.
- Blog trả lời câu hỏi thông tin, trang dịch vụ nhận khách có ý định đặt xe.
- Mỗi bài blog có ít nhất 2 link trong nội dung trỏ về trang dịch vụ, anchor text chứa từ khoá của trang đó.

### 2b. Từ khoá mở rộng

Ngoài nhóm "thuê xe du lịch", đây là những cách khác khách tìm cùng dịch vụ.

> **Lượng tìm kiếm chưa được đo.** Danh sách dựa trên cách người Việt thường gõ tìm. Trước khi làm trang mới, kiểm tra lại theo mục 3.6. Chỉ nhắm những dịch vụ công ty thật sự làm (Q6).

| # | Nhóm | Từ khoá mẫu | Trang nhắm | Mức ưu tiên |
|---|---|---|---|---|
| K1 | **Đưa đón sân bay** | xe đưa đón sân bay Buôn Ma Thuột; thuê xe sân bay BMT; xe từ sân bay Buôn Ma Thuột về trung tâm; taxi sân bay Buôn Ma Thuột | `/thue-xe/dua-don-san-bay` *(mới)* | **Cao.** Khách cần đặt ngay; site nhắc "sân bay" ở 8 file nhưng chưa có trang riêng |
| K2 | **Tuyến liên tỉnh** | thuê xe Buôn Ma Thuột đi Đà Lạt / Nha Trang / Pleiku / Quy Nhơn / Sài Gòn / Măng Đen / Tuy Hòa; xe 1 chiều BMT đi Sài Gòn; thuê xe Sài Gòn đi Buôn Ma Thuột | `/thue-xe/du-lich-tay-nguyen` (mỗi tuyến một H2). Có thể tách 1–2 tuyến đông khách nhất thành trang riêng | **Cao** |
| K3 | **Điểm du lịch trong tỉnh** | thuê xe đi Buôn Đôn / Hồ Lắk / thác Dray Nur / Yok Đôn / Bảo tàng Thế giới Cà phê; thuê xe đi chơi Buôn Ma Thuột 1 ngày | `/thue-xe/du-lich-dak-lak` + link từ blog địa điểm | Trung bình |
| K4 | **Cưới hỏi, sự kiện, việc riêng** | thuê xe cưới Buôn Ma Thuột; thuê xe hoa Đắk Lắk; xe chở khách đám cưới; thuê xe đi lễ chùa; thuê xe đám hiếu; thuê xe team building / hội nghị Đắk Lắk | `/thue-xe/cuoi-hoi-su-kien` *(mới, chỉ khi Q6 = có)* | Trung bình |
| K5 | **Doanh nghiệp, hợp đồng** | thuê xe theo tháng Buôn Ma Thuột; thuê xe đưa đón công nhân / nhân viên / học sinh Đắk Lắk; thuê xe hợp đồng có hoá đơn VAT | `/thue-xe/doanh-nghiep` | Trung bình |
| K6 | **Mùa vụ, lễ Tết** | thuê xe Tết Buôn Ma Thuột; thuê xe về quê ăn Tết; thuê xe dịp 30/4, hè, Lễ hội Cà phê Buôn Ma Thuột | Bài blog theo mùa → link về `/bang-gia`, `/thue-xe` | Trung bình. Đăng trước mùa 1–2 tháng |
| K7 | **Câu hỏi về giá, cách đặt** | thuê xe 7 chỗ đi Buôn Đôn bao nhiêu tiền; giá thuê xe 16 chỗ đi Đà Lạt từ Buôn Ma Thuột; thuê xe có tài xế 1 ngày giá bao nhiêu; có phải trả tiền ăn ở cho tài xế không | FAQ của `/bang-gia` và các trang loại xe | **Cao.** Đây là dạng câu hỏi Gemini / AI Overviews hay trả lời |
| K8 | **Cách viết khác** | BMT, Ban Mê, Daklak; gõ không dấu "thue xe buon ma thuot" | Không làm trang riêng. Cho các cách viết này xuất hiện tự nhiên trong nội dung | Thấp |

---

## 3. Chủ doanh nghiệp cần quyết định trước khi làm

| # | Câu hỏi | Ảnh hưởng tới |
|---|---|---|
| Q1 | ✅ **Đã trả lời (2026-11-26): không cho thuê xe tự lái**, mọi chuyến đều có tài xế. Theo nhánh "không có" ở mục 1.3. | Mục 1.3 |
| Q2 | ✅ **Đã trả lời (2026-11-27): dùng giá trên `/bang-gia`** (`src/features/bang-gia/price-tables.ts`). | Mục 2.1, 3.1 |
| Q3 | ✅ **Đã trả lời: có làm.** Chủ doanh nghiệp chọn tuyến từ danh sách đề xuất ở mục 3.1. | Mục 3.1 |
| Q4 | ✅ **Đã trả lời: tác giả là Luke Nguyễn, blogger du lịch.** Không có ảnh, nên hộp tác giả chỉ có tên và giới thiệu. | Mục 3.3 |
| Q5 | ✅ **Đã trả lời: dùng tên tỉnh mới, ghi tên cũ trong ngoặc bên cạnh**, ví dụ "Gia Nghĩa (Lâm Đồng, trước là Đắk Nông)". Doanh nghiệp vẫn giới thiệu là ở Đắk Lắk (tỉnh cũ). | Mục 2.4, 3.1 |
| Q6 | ✅ **Đã trả lời: có nhận** xe cưới, đám hiếu, đi lễ, xe 1 chiều liên tỉnh, đưa đón theo tháng. Giá theo `/bang-gia`. | Mục 2.5, 3.1, 3.7 |

---

## 4. Ưu tiên 1 — làm trong tuần đầu

### 1.1 Link nội bộ từ blog về trang dịch vụ (lỗi nặng nhất)

**Hiện trạng:** cả 18 bài blog không có link nào trong nội dung trỏ tới `/thue-xe`, `/thue-xe/du-lich-dak-lak`, `/bang-gia` hay trang loại xe. Bài chỉ link về `/`, `/gioi-thieu` và `/lien-he`.

**Việc cần làm:**
- [x] **Code:** thêm khối "Dịch vụ liên quan" vào template bài viết, ngay trước "Bài viết liên quan". Khối này hiện link tới trang dịch vụ phù hợp chủ đề bài (map theo slug bài hoặc theo tag). File: `src/app/[locale]/news/[slug]/content.vi.tsx`, gần dòng 327–334.
- [ ] **Code:** đổi nút kêu gọi cuối bài đang trỏ về `/lien-he` (khoảng dòng 327) thành trang dịch vụ phù hợp, hoặc hiện cả hai.
- [ ] **Sanity (sửa nội dung bài):** trong thân mỗi bài, thêm 2–3 link có anchor chứa từ khoá theo bảng sau:

| Bài | Link tới |
|---|---|
| thue-xe-di-du-lich, thue-xe-co-tai-xe-buon-ma-thuot | `/` (thuê xe du lịch Buôn Ma Thuột), `/thue-xe` |
| kinh-nghiem-di-buon-don-tu-tuc, thac-dray-nur-…, top-5-…, top-10-…, food-tour-…, san-may-…, kham-pha-am-thuc-… | `/thue-xe/du-lich-dak-lak`, `/tour-dak-lak` |
| thue-xe-du-lich-bmt-da-lat-nha-trang, tour-mangden-kontum-pleiku-daklak | `/thue-xe/du-lich-tay-nguyen` (sau khi tạo), `/thue-xe/thue-xe-16-cho` |
| review-xe-7-cho-tay-nguyen-… | `/thue-xe/thue-xe-7-cho` |
| thue-xe-di-cong-tac | `/thue-xe/doanh-nghiep` |
| kinh-nghiem-thue-xe-tiet-kiem, cam-nang-camping-… | `/bang-gia`, `/thue-xe` |
| goi-tour-daklak-mua-he, dak-lak-nguon-goc-… | `/tour-dak-lak`, `/thue-xe/du-lich-dak-lak` |

**Hoàn thành khi:** mỗi bài blog có ít nhất 2 link trong nội dung trỏ tới trang dịch vụ (kiểm tra lại bằng script quét).

### 1.2 Phân lại từ khoá cho trang chủ và trang du lịch Đắk Lắk

- [ ] **Trang chủ:** sửa title, mô tả và danh sách từ khoá trong `src/lib/i18n/dictionaries/vi.ts`, khối `site:`.
  - Title gợi ý: `Thuê Xe Du Lịch Buôn Ma Thuột | Xe 4–45 Chỗ Có Tài Xế | DVDL` (≤ 60 ký tự trước phần tên thương hiệu)
  - Mô tả gợi ý: `Thuê xe du lịch Buôn Ma Thuột có tài xế – xe 4, 7, 16, 29, 45 chỗ & limousine đời mới. Đưa đón sân bay BMT, đi Buôn Đôn, Hồ Lắk, liên tỉnh Tây Nguyên. Gọi 0941.437.070.`
- [ ] **Trang chủ:** đổi H1 thành `Thuê Xe Du Lịch Buôn Ma Thuột – Xe 4 đến 45 Chỗ Có Tài Xế`. File: `src/features/trang-chu/cabin-hero.tsx`, khoảng dòng 116, hoặc chuỗi tương ứng trong dictionary.
- [ ] **Trang chủ:** thêm khoảng 300–500 chữ nội dung dịch vụ và một mục FAQ (4–6 câu hỏi kèm schema FAQPage). Hiện trang chỉ có 690 chữ.
- [ ] **`/thue-xe`:** đổi title thành `Thuê Xe Buôn Ma Thuột Có Tài Xế – 4 đến 45 Chỗ`. File: `src/app/[locale]/car-rental/seo.ts`.
- [ ] Bổ sung "Tây Nguyên" vào một H2 của `/thue-xe/du-lich-dak-lak`, ví dụ "Tuyến liên tỉnh Tây Nguyên". File: `src/app/[locale]/car-rental/dak-lak-travel/content.ts`.

**Hoàn thành khi:** không còn 2 trang có H1 hoặc title nhắm cùng một từ khoá chính.

### 1.3 Xử lý mâu thuẫn "thuê xe tự lái" (chờ Q1)

- **Nếu không có dịch vụ tự lái:**
  - [ ] Bỏ `"thuê xe tự lái Buôn Ma Thuột"` khỏi `site.keywords` trong `vi.ts`.
  - [ ] Trong Sanity, sửa 6 bài sau thành "xe có tài xế": `cam-nang-camping-…`, `san-may-…`, `review-xe-7-cho-…`, `food-tour-…`, `thue-xe-du-lich-bmt-da-lat-nha-trang`, `thac-dray-nur-…`, cùng mô tả của `thue-xe-co-tai-xe-buon-ma-thuot`.
- **Nếu có dịch vụ tự lái:** sửa FAQ trong `car-rental/seo.ts` và chính sách trong `booking-policy/content.ts` cho khớp, rồi cân nhắc làm trang riêng `/thue-xe/tu-lai`.

### 1.4 Sửa schema loại doanh nghiệp

- [x] Tại `src/app/[locale]/page.tsx:80`, đổi `"@type": ["RentalCarAgency", "TravelAgency"]` thành `["AutoRental", "TravelAgency"]`. `RentalCarAgency` không phải loại có trên schema.org.
- [ ] Kiểm tra lại bằng Rich Results Test và Schema Markup Validator.

---

## 5. Ưu tiên 2 — tuần 2–3

### 2.1 Sáu trang loại xe

Sửa trong `src/app/[locale]/car-rental/[slug]/seo.ts` và dữ liệu xe tại `src/lib/data/car-rental.ts`.

- [x] Sửa mẫu mô tả đang lặp chữ "tại" ("…tại Buôn Ma Thuột **tại** DVDL…"). Viết mô tả riêng cho từng xe, có giá và nhu cầu phù hợp. Ví dụ với xe 16 chỗ: đoàn 10–15 người, đi Buôn Đôn, đưa đón sân bay.
- [x] Title có thêm giá: `Thuê Xe 7 Chỗ Buôn Ma Thuột – Từ X đ/ngày, Có Tài Xế`.
- [x] Thêm schema FAQPage cho mục "Câu hỏi thường gặp" đã có sẵn trên trang.
- [ ] Bỏ emoji ở đầu các H2.
- [ ] Viết phần nội dung riêng cho từng xe (mẫu xe cụ thể, ảnh thật, trường hợp nên dùng) để các trang bớt giống nhau.

### 2.2 Bảng giá, giới thiệu, liên hệ

- [ ] **`/bang-gia`** (`src/app/[locale]/pricing/seo.ts` và `src/features/bang-gia/`):
  - Đổi title thành `Bảng Giá Thuê Xe Du Lịch Buôn Ma Thuột – Đắk Lắk 2026`.
  - Thêm link từ mỗi bảng giá tới trang loại xe tương ứng (hiện trang chỉ có 1 link nội bộ).
  - Đổi H2 "Mức giá thuê xe du lịch không cố định." thành một câu có thông tin cụ thể.
- [ ] **`/gioi-thieu`:**
  - Đổi H1 thành `Về DVDL Đại Dương Ban Mê – Thuê Xe Du Lịch Buôn Ma Thuột Từ 2018`.
  - Thêm số xe, ảnh đội ngũ thật, giấy phép kinh doanh vận tải.
  - Thêm link tới các trang dịch vụ.
- [ ] **`/lien-he`** (hiện 93 chữ, không có link nội bộ):
  - Ghi đầy đủ tên, địa chỉ, SĐT, giờ làm việc dạng chữ, khớp từng ký tự với Google Business Profile.
  - Thêm khu vực phục vụ.
  - Thêm link tới các trang dịch vụ chính.

### 2.3 Gộp các bài blog trùng chủ đề

- [ ] Gộp `thue-xe-co-tai-xe` (623 chữ) vào `thue-xe-co-tai-xe-buon-ma-thuot`. Chuyển hướng 301 slug cũ sang slug mới (thêm vào cấu hình redirect trong `next.config.ts` hoặc `src/proxy.ts`).
- [ ] Bài `thue-xe-di-du-lich` đang tranh từ khoá với trang chủ. Chọn một trong hai cách:
  - (a) chuyển hướng 301 về `/` và đưa phần nội dung hay sang trang chủ;
  - (b) viết lại thành bài thông tin "Kinh nghiệm thuê xe du lịch Buôn Ma Thuột" và link về `/`.
  - **Đề xuất: (a).**

### 2.4 Cập nhật năm và địa danh cũ

- [ ] `kinh-nghiem-di-buon-don-tu-tuc`: đổi "2024" thành "2026" trong title và H1.
- [ ] Đổi "2025" thành "2026" trong H2 của các bài: `thue-xe-co-tai-xe`, `thue-xe-di-du-lich`, `thue-xe-di-cong-tac`, `goi-tour-daklak-mua-he`, `kinh-nghiem-thue-xe-tiet-kiem`, `tour-mangden-kontum-pleiku-daklak`.
- [~] Cập nhật tên tỉnh theo Q5 (đã làm ở /bang-gia, trang du lịch Đắk Lắk, trang Tây Nguyên; còn blog và llms-full.txt). Câu "Đắk Nông, Gia Lai, Lâm Đồng, Khánh Hòa" nằm trong `src/lib/i18n/dictionaries/vi.ts` (khoảng dòng 402), và còn trong blog cùng `llms-full.txt`.

### 2.5 Trang đưa đón sân bay — K1 (chờ Q6)

- [ ] Thêm route `airportTransfer: { vi: "/thue-xe/dua-don-san-bay", en: "/en/car-rental/airport-transfer" }` vào `src/lib/i18n/routes.ts`.
- [ ] Tạo trang theo cấu trúc của `car-rental/dak-lak-travel/`. Nội dung gồm:
  - Giá đưa đón từ sân bay Buôn Ma Thuột về trung tâm và các điểm chính, theo từng loại xe.
  - Khoảng cách và thời gian chạy.
  - Cách đặt xe; tài xế đón ở đâu, có cầm bảng tên không; chính sách khi chuyến bay trễ.
- [ ] Title gợi ý: `Xe Đưa Đón Sân Bay Buôn Ma Thuột – Có Tài Xế, Giá Từ X đ`.
- [ ] Schema: Service, FAQPage, BreadcrumbList.
- [ ] Thêm link tới trang mới từ: trang chủ, `/thue-xe`, `/bang-gia` (cạnh bảng giá đưa đón sân bay đã có), và các bài blog nhắc tới sân bay.

### 2.6 FAQ về giá theo câu hỏi thật — K7 (chờ Q2)

- [ ] Thêm 5–8 câu hỏi dạng "… bao nhiêu tiền" vào FAQ của `/bang-gia` và từng trang loại xe. Mỗi câu trả lời 1–2 câu, có số cụ thể và năm 2026.
- [ ] Kèm schema FAQPage. Làm cùng việc 2.1 cho các trang loại xe.

### 2.7 Đưa từ khoá doanh nghiệp vào trang doanh nghiệp — K5

- [ ] Thêm H2 và nội dung cho các cụm: thuê xe theo tháng, đưa đón công nhân / nhân viên / học sinh, hợp đồng có hoá đơn VAT. File: `src/app/[locale]/car-rental/corporate/content.ts`.

---

## 6. Ưu tiên 3 — tuần 3–6

### 3.1 Tạo trang `/thue-xe/du-lich-tay-nguyen` ✅ xong 2026-11-28: tuyến A1–A6, B2–B4, C1–C3; giá tính từ /bang-gia trong `central-highlands/routes-data.ts`

- [x] Thêm route `carRentalHighlands: { vi: "/thue-xe/du-lich-tay-nguyen", en: "/en/car-rental/central-highlands" }` vào `src/lib/i18n/routes.ts`.
- [x] Tạo trang theo cấu trúc của `car-rental/dak-lak-travel/` (gồm `page.tsx`, `content.ts`, `seo.ts`).
- [x] Nội dung, khoảng 1.500 chữ trở lên:
  - Các tuyến từ Buôn Ma Thuột đi Pleiku, Kon Tum – Măng Đen, Đà Lạt, Nha Trang, Quy Nhơn, Gia Nghĩa, Tuy Hòa, Sài Gòn (nhóm từ khoá K2). Mỗi tuyến là một H2 dạng "Thuê xe Buôn Ma Thuột đi …", ghi km, thời gian chạy, giá theo loại xe, giá 1 chiều và khứ hồi.
  - Nếu Search Console cho thấy 1–2 tuyến có nhiều lượt tìm, tách tuyến đó thành trang riêng (ví dụ `/thue-xe/buon-ma-thuot-di-da-lat`).
  - Lịch trình mẫu 3N2Đ và 5N4Đ.
  - FAQ.
- [x] Schema: Service, FAQPage, BreadcrumbList.
- [x] Thêm link tới trang mới từ: trang chủ, `/thue-xe`, `/thue-xe/du-lich-dak-lak`, `/tour-dak-lak`, bài `tour-mangden-…`, bài `thue-xe-du-lich-bmt-da-lat-nha-trang`.
- [x] Thêm trang vào sitemap (kiểm tra `src/app/sitemap.ts`).

### 3.2 Rút gọn title và mô tả blog

- [ ] Title bài viết dưới 60 ký tự trước phần ` | DVDL Đại Dương Ban Mê`. Hiện các title dài 80–106 ký tự.
- [ ] Mô tả dài 120–155 ký tự. Hiện 15/18 bài vượt 160 ký tự. Bỏ các câu kiểu "Đặt xe ngay để nhận ưu đãi cực hot!".
- [ ] Trang `/tin-tuc` và khối tin tức ở trang chủ: đổi thẻ của tiêu đề bài từ H2 bị cắt "…" sang `h3`, hiện tiêu đề đầy đủ (dùng CSS line-clamp thay cho việc cắt chuỗi).

### 3.3 Tăng độ tin cậy nội dung cho Google và Gemini (chờ Q4)

- [ ] Đổi tác giả trong schema Article từ Organization sang Person (tên thật, giới thiệu, ảnh), kèm hộp tác giả cuối bài.
- [ ] Viết lại FAQ trên các trang dịch vụ theo dạng **câu hỏi thật → trả lời 1–2 câu có số cụ thể** (giá, km, thời gian), ghi rõ năm 2026.
- [ ] Viết lại bài `tour-mangden-kontum-pleiku-daklak` (hiện 829 chữ, không nhắc dịch vụ thuê xe) thành bài trụ cho chủ đề Tây Nguyên.

### 3.4 Ảnh

- [ ] Viết alt cho 6 ảnh xe ở trang chủ (`src/features/trang-chu/fleet-lineup.tsx:61`, đang để `alt=""`). Ví dụ: `alt="Xe 7 chỗ cho thuê du lịch Buôn Ma Thuột"`. Bản tiếng Anh cũng vậy.

### 3.5 Bản tiếng Anh (thấp nhất)

- [ ] Các trang loại xe tiếng Anh mỏng (300–390 chữ), `/en/contact` chỉ 71 chữ.
- [ ] Rút gọn title `/en/dak-lak-tours` (75 ký tự) và `/en/car-rental/corporate` (82 ký tự).

### 3.6 Kiểm tra lượng tìm kiếm cho từ khoá mở rộng

Làm trước khi tạo trang mới ở mục 2.5, 3.1, 3.7.

- [ ] **Google Search Console** → Hiệu suất → Truy vấn: lọc theo "sân bay", "đi Đà Lạt", "cưới", "theo tháng"… để xem truy vấn nào site đã được hiển thị nhưng chưa có trang nhắm riêng.
- [ ] **Google Keyword Planner** (miễn phí trong Google Ads): nhập các cụm K1–K7 để lấy lượng tìm kiếm hằng tháng.
- [ ] **Gõ thử trên Google:** ghi lại gợi ý tự động, mục "Mọi người cũng hỏi" và "Tìm kiếm liên quan". Đưa các câu hỏi tìm được vào FAQ (mục 2.6).
- [ ] Cập nhật cột "Mức ưu tiên" ở bảng 2b theo số liệu thật.

### 3.7 Trang cưới hỏi / sự kiện và bài blog theo mùa — K4, K6 (chờ Q6)

- [ ] **Nếu Q6 = có:** tạo trang `/thue-xe/cuoi-hoi-su-kien`, gồm xe cưới / xe hoa, xe chở khách, đi lễ, team building, hội nghị. Link từ trang chủ và `/thue-xe`.
- [ ] **Lịch bài blog theo mùa.** Mỗi bài link về `/bang-gia` và `/thue-xe`.
  - Thuê xe Tết Buôn Ma Thuột / về quê ăn Tết: đăng trước Tết 1,5–2 tháng.
  - Thuê xe dịp 30/4 – 1/5: đăng trong tháng 3.
  - Thuê xe đi chơi hè: đăng trong tháng 4–5.
  - Lễ hội Cà phê Buôn Ma Thuột: đăng khi có lịch chính thức của năm tổ chức.
- [ ] Giữ cùng một URL cho mỗi bài và cập nhật năm hằng năm, thay vì viết bài mới mỗi năm.

### 3.8 Cách viết khác — K8

- [ ] Khi viết lại nội dung, cho "BMT", "Ban Mê", "Daklak" xuất hiện tự nhiên vài lần, không nhồi. Không cần làm gì cho dạng gõ không dấu.

---

## 7. Ngoài website (chủ doanh nghiệp tự làm, song song)

Quyết định vị trí trong khối bản đồ Google Maps và được Gemini trả lời cho câu hỏi địa phương.

- [ ] **Google Business Profile:**
  - Danh mục chính "Dịch vụ cho thuê xe", danh mục phụ "Đại lý du lịch".
  - Khu vực phục vụ: Buôn Ma Thuột, Đắk Lắk, các tỉnh Tây Nguyên.
  - Ảnh xe thật, giờ mở cửa, đăng bài định kỳ hằng tuần.
- [ ] **Đánh giá:**
  - Gửi link đánh giá cho khách sau mỗi chuyến.
  - Khuyến khích khách nhắc loại xe và tuyến đường, ví dụ "thuê xe 16 chỗ đi Buôn Đôn".
  - Trả lời mọi đánh giá.
- [ ] **NAP** (tên, địa chỉ, SĐT) giống hệt nhau trên website, GBP, Facebook, Zalo OA và các danh bạ.
- [ ] **Được nhắc tên ở nơi khác:** Tripadvisor, Facebook fanpage, các nhóm du lịch Đắk Lắk / Tây Nguyên, báo và trang du lịch địa phương.

---

## 8. Đo lường

| Chỉ số | Công cụ | Tần suất | Mục tiêu sau 3 tháng |
|---|---|---|---|
| Vị trí trung bình của 3 từ khoá chính | Google Search Console → Hiệu suất → lọc theo truy vấn | Hằng tuần | Top 10 cho "Đắk Lắk", top 20 cho "Buôn Ma Thuột" và "Tây Nguyên" |
| Lượt hiển thị và lượt nhấp cho các trang dịch vụ | Search Console → Trang | Hằng tuần | Tăng sau mỗi đợt sửa |
| Lượt xem, cuộc gọi và chỉ đường từ GBP | Google Business Profile → Hiệu suất | Hằng tháng | Tăng đều |
| Có được AI nhắc tới không | Tự hỏi Gemini và Google AI Mode 5 câu cố định (bên dưới) | Hằng tháng | Được nhắc tên hoặc dẫn link ở ít nhất 2/5 câu |
| Link nội bộ từ blog | Chạy lại script quét | Sau ưu tiên 1 | 18/18 bài có ≥ 2 link tới trang dịch vụ |

Bộ câu hỏi kiểm tra AI (giữ nguyên để so sánh qua từng tháng):
1. thuê xe du lịch Buôn Ma Thuột ở đâu uy tín
2. thuê xe 7 chỗ có tài xế ở Đắk Lắk giá bao nhiêu
3. thuê xe 16 chỗ đi Buôn Đôn
4. thuê xe du lịch Tây Nguyên 5 ngày
5. từ sân bay Buôn Ma Thuột về trung tâm thuê xe nào
6. thuê xe Buôn Ma Thuột đi Đà Lạt giá bao nhiêu
7. thuê xe cưới Buôn Ma Thuột *(chỉ khi Q6 = có)*

**Thời gian kỳ vọng:** thay đổi trên website thường mất 2–12 tuần mới thấy trên thứ hạng. Việc gửi lại sitemap và submit IndexNow (`scripts/indexnow_submit.mjs`) sau mỗi đợt sửa giúp Google và Bing thu thập nhanh hơn.

---

## 9. Tóm tắt thứ tự thực hiện

| Tuần | Việc | Ai làm | Chờ quyết định |
|---|---|---|---|
| 1 | 1.1 Link nội bộ (code + Sanity), 1.2 Phân lại từ khoá, 1.4 Schema | Dev + người biên tập nội dung | — |
| 1 | 1.3 Vấn đề "tự lái" | Dev + người biên tập nội dung | Q1 |
| 1–2 | 3.6 Kiểm tra lượng tìm kiếm cho từ khoá mở rộng | Chủ doanh nghiệp / dev | — |
| 2–3 | 2.1 Trang loại xe, 2.2 Bảng giá / giới thiệu / liên hệ, 2.3 Gộp bài, 2.4 Năm và địa danh | Dev + người biên tập nội dung | Q2, Q5 |
| 2–3 | 2.5 Trang đưa đón sân bay, 2.6 FAQ về giá, 2.7 Từ khoá doanh nghiệp | Dev + người biên tập nội dung | Q2, Q6 |
| 3–6 | 3.1 Trang Tây Nguyên (gồm các tuyến liên tỉnh), 3.2 Title blog, 3.3 Độ tin cậy, 3.4 Ảnh, 3.5 Tiếng Anh | Dev + người biên tập nội dung | Q2, Q3, Q4 |
| 4–6 | 3.7 Trang cưới hỏi / sự kiện, lịch bài theo mùa; 3.8 Cách viết khác | Dev + người biên tập nội dung | Q6 |
| Liên tục | 7. GBP, đánh giá, NAP, được nhắc tên ở nơi khác | Chủ doanh nghiệp | — |
| Hằng tháng | 8. Đo lường | Chủ doanh nghiệp / dev | — |
