# Kế hoạch hành động SEO: dvdldaiduong.com (2026-11-26)

Dựa trên [FULL-AUDIT-REPORT-2026-11-26.md](./FULL-AUDIT-REPORT-2026-11-26.md). Điểm hiện tại là **73/100**. Nếu làm xong Giai đoạn 1 và 2, ước tính site lên khoảng 82–85.

Cách đọc các cột:
- **Ai làm:** 💻 là việc sửa code (Claude làm được ngay), 👤 là việc cần chủ doanh nghiệp, 📝 là việc trong Sanity CMS.
- **Công sức:** S dưới 1 giờ, M từ nửa ngày đến 1 ngày, L nhiều ngày.

## Giai đoạn 1: Sửa gấp (tuần 1)

| # | Việc | Ai làm | Công sức | Tham chiếu |
|---|---|---|---|---|
| 1 | Bỏ CSP nonce và `headers()` trong layout, chuyển sang CSP tĩnh trong `next.config.ts` để các trang được render tĩnh và cache lại ở CDN | 💻 | M | T1 |
| 2 | Thêm `"regions": ["sin1"]` vào `vercel.json`, cache kết quả `postExists` trong proxy | 💻 | S | T2 |
| 3 | Đổi title, H1 và description trang chủ sang "thuê xe du lịch Buôn Ma Thuột"; đổi title `/thue-xe/du-lich-dak-lak` để nhắm vào các điểm đến | 💻 | S | O1/C1 |
| 4 | Đặt đoạn tóm tắt 40–60 từ có khoảng giá lên đầu `/bang-gia`; thêm "Buôn Ma Thuột" và "có tài xế" vào title; hiển thị ngày cập nhật giá | 💻 | S | GEO #1, SXO #2 |
| 5 | Chốt chuyện "xe tự lái" (Q1), sau đó viết lại các đoạn và meta description của 7+ bài liên quan | 👤 rồi 📝 | M | C3 |
| 6 | Gỡ GA4 bị nạp trùng, chỉ giữ GTM | 💻 | S | Perf |

## Giai đoạn 2: Cải thiện quan trọng (tuần 2–3)

| # | Việc | Ai làm | Công sức | Tham chiếu |
|---|---|---|---|---|
| 7 | Thêm 2–3 link trong nội dung từ mỗi bài blog về trang dịch vụ, theo bảng ánh xạ; ngược lại, trang dịch vụ link tới 2–3 bài liên quan | 📝 | M | O3 |
| 8 | Phát node `#business` trên cả 2 ngôn ngữ; thêm AboutPage, ContactPage, Blog cho bản en; thêm BreadcrumbList cho trang du lịch Đắk Lắk; sửa AggregateOffer | 💻 | M | S-02..S-05 |
| 9 | Thay `sameAs` Google bằng link CID chuẩn; thêm Zalo vào `sameAs`; thêm nút "Đánh giá trên Google"; **không** gắn `aggregateRating` | 👤 rồi 💻 | S | S-01, Local |
| 10 | Đồng bộ giờ mở cửa (schema và nội dung); mở rộng `areaServed` sang Tây Nguyên; thêm `contactPoint` | 👤 rồi 💻 | S | Local |
| 11 | Thêm trường `seoTitle` và `seoDescription` trong Sanity; rút gọn 16 title và 12 description | 💻 rồi 📝 | M | O2/O4 |
| 12 | Gọi `notFound()` cho phân trang vượt giới hạn; xoá dòng `Host:` và `next-sitemap`; redirect apex chỉ còn 1 lần; bổ sung `base-uri`, `form-action`, `frame-ancestors` vào CSP | 💻 | S | T4/T5/T7/T8 |
| 13 | Thêm `noindex` cho `/en/news` và bỏ khỏi sitemap (hoặc dịch blog sang tiếng Anh) | 💻 | S | T3 |
| 14 | Đăng ký Bing Webmaster Tools và bật IndexNow; xác minh Google Search Console | 👤 | S | GEO |

## Giai đoạn 3: Nội dung và uy tín (tháng 2)

| # | Việc | Ai làm | Công sức | Tham chiếu |
|---|---|---|---|---|
| 15 | Ảnh thật cho từng loại xe (ít nhất 3 ảnh/loại), tài xế, văn phòng; thay ảnh render của hãng | 👤 | L | I1/C2 |
| 16 | Tác giả có tên và trang tác giả; đổi `author` sang Person; đưa giấy phép kinh doanh vận tải và mã số thuế lên `/gioi-thieu` | 👤 rồi 💻 | M | C2 |
| 17 | Làm mới các bài có năm cũ (Buôn Đôn 2024, H2 ghi 2025); hiển thị "Cập nhật lần cuối" | 📝 | M | C4 |
| 18 | Gộp `thue-xe-co-tai-xe` vào `thue-xe-co-tai-xe-buon-ma-thuot` bằng redirect 301 | 💻 rồi 📝 | S | C5 |
| 19 | Tạo trang `/thue-xe/dua-don-san-bay` (K1) và `/thue-xe/du-lich-tay-nguyen` (K2) | 💻 rồi 📝 | L | Local, keyword plan |
| 20 | Bổ sung 3 mục còn thiếu cho trang xe `/en`; thêm giá USD tham khảo và WhatsApp | 💻 | M | C6, persona |
| 21 | Đăng ký citation: Bing Places, Apple Business Connect, Cốc Cốc Map, Trang Vàng, TripAdvisor | 👤 | M | Local |
| 22 | Thêm ảnh vào thân bài cho 11 bài chỉ có ảnh bìa (ít nhất 1 ảnh cho mỗi 400 từ) | 📝 | L | I3 |

## Giai đoạn 4: Theo dõi (liên tục)

- Mỗi tháng: đăng 1 bài mới hoặc làm mới 1 bài, ưu tiên bài theo mùa (Tết, 30/4, Lễ hội Cà phê). Đăng trước mùa 1–2 tháng.
- Sau khi làm việc #3: theo dõi trong Search Console xem trang nào xếp hạng cho "thuê xe du lịch Đắk Lắk" và "…Buôn Ma Thuột".
- Đo lượt bấm gọi và Zalo bằng sự kiện GA4.
- Xin review Google đều đặn sau mỗi chuyến đi.
- Chạy lại audit vào khoảng tháng 2/2027. Nên cấu hình Google API để có dữ liệu Core Web Vitals thực tế.
