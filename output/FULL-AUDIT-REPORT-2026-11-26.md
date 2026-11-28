# Audit SEO toàn site: dvdldaiduong.com

**Site:** https://www.dvdldaiduong.com/
**Ngày audit:** 2026-11-26
**Số trang quét:** 52 (toàn bộ sitemap: 34 trang tiếng Việt, 18 trang `/en`). Cả 52 trang trả về 200.
**So với:** [FULL-AUDIT-REPORT.md](./FULL-AUDIT-REPORT.md) (2026-06-12)
**Chi tiết từng mảng:** [`dvdldaiduong.com-audit/findings/`](../dvdldaiduong.com-audit/findings/), gồm technical, content, onpage, schema, geo, local, sxo.
**Kế hoạch hành động:** [ACTION-PLAN-2026-11-26.md](./ACTION-PLAN-2026-11-26.md)

> **Giới hạn của lần audit này:**
> - Không có Google API, Moz hay DataForSEO, nên Core Web Vitals chỉ là ước lượng. PageSpeed Insights không dùng key trả lỗi 429.
> - Không xem được thứ hạng thật, số review trên Google Business Profile, cũng như backlink.
> - Lần này chấm **khắt khe hơn** lần 06/2026, nhất là về E-E-A-T, review và internal link. Một phần điểm giảm là do cách chấm, không phải site tệ đi. Mục 9 tách rõ phần nào là hồi quy thật.

---

## 1. Tóm tắt

### Điểm SEO Health: **73 / 100 (C+)**

| Mảng | Điểm | Trọng số | Quy đổi | Lần trước |
|---|---|---|---|---|
| Kỹ thuật | 80 | 22% | 17,6 | 88 |
| Chất lượng nội dung | 66 | 23% | 15,2 | 86 |
| On-page | 66 | 20% | 13,2 | 85 |
| Schema | 82 | 10% | 8,2 | 90 |
| Hiệu năng (ước lượng) | 68 | 10% | 6,8 | 75 |
| Sẵn sàng cho AI search | 80 | 10% | 8,0 | 78 |
| Hình ảnh | 78 | 5% | 3,9 | 90 |
| **Tổng** | | | **72,9** | 82 |

Các điểm phụ (không tính vào tổng):
- **Local SEO: 58/100.** Phần review chỉ được 5/20.
- **SXO gap: 61/100.**
- **Persona:** gia đình 67, doanh nghiệp 58, khách nước ngoài (`/en`) 47.

### Loại hình doanh nghiệp
Doanh nghiệp địa phương dạng **kết hợp**: có văn phòng ở 252/6 Phan Huy Chú, Buôn Ma Thuột, và phục vụ cả khu vực Tây Nguyên. Chỉ cho thuê xe **có tài xế**, có thêm tour. Site song ngữ vi (mặc định) và en.

### 5 vấn đề lớn nhất
1. **Cả site bị render động, không được cache ở CDN.** Đây là **hồi quy** so với lần trước. Nguyên nhân là `headers()` lấy CSP nonce ở `src/app/[locale]/layout.tsx:106`. Thêm vào đó function chạy ở Mỹ (`iad1`). Hệ quả: TTFB cao và không ổn định. *Mức: Cao.*
2. **Trang chủ và `/thue-xe/du-lich-dak-lak` tranh nhau cùng từ khoá.** Title và H1 gần như giống hệt nhau, trong khi trang chủ lại không có cụm "Buôn Ma Thuột", tức trái với kế hoạch từ khoá. *Mức: Cao.*
3. **Cả 18 bài blog không có link nào trong nội dung trỏ về trang dịch vụ.** Bài viết hút được traffic nhưng không đẩy sức mạnh sang các trang tạo doanh thu. *Mức: Cao.*
4. **Tín hiệu E-E-A-T yếu và có thông tin sai:**
   - Không có tác giả có tên.
   - Ảnh xe là ảnh quảng cáo của hãng.
   - Không có giấy phép hay mã số thuế.
   - Ít nhất 7 bài quảng cáo "thuê xe tự lái" trong khi công ty chỉ cho thuê có tài xế.

   *Mức: Cao.*
5. **Thiếu review thật.** Không có nút "Viết đánh giá Google", testimonial do site tự viết và không có nguồn, `sameAs` Google vẫn chỉ là URL tìm kiếm. *Mức: Cao (cho local).*

### 5 việc làm nhanh, hiệu quả cao
1. Đổi title, H1 và meta description trang chủ sang "thuê xe du lịch Buôn Ma Thuột" (đề xuất cụ thể ở mục 4).
2. Thêm 2–3 link trong nội dung từ mỗi bài blog về trang dịch vụ (bảng ánh xạ ở `findings/onpage.md` O3).
3. Đặt `"regions": ["sin1"]` trong `vercel.json`. Chỉ cần sửa 1 dòng.
4. Viết lại đầu trang `/bang-gia`: đoạn tóm tắt 40–60 từ có khoảng giá theo loại xe, ghi rõ "có tài xế", và thêm "Buôn Ma Thuột" vào title. Từ khoá "bảng giá thuê xe du lịch Đắk Lắk" gần như **chưa có đối thủ**.
5. Thay `sameAs` Google bằng link Google Business Profile chuẩn (dạng CID), rồi thêm nút "Đánh giá chúng tôi trên Google".

---

## 2. Kỹ thuật: 80/100

**Đã đạt:**
- HTTPS, và HSTS **đã sửa** thành `max-age=63072000; includeSubDomains; preload`.
- Permissions-Policy đầy đủ.
- Canonical đúng ở 52/52 trang.
- robots.txt mở, chỉ chặn `/api/` và `/studio/`.
- Sitemap có 52 URL, khớp với kết quả crawl, `lastmod` lấy từ git.
- Nội dung, H1 và JSON-LD đều có sẵn trong HTML trả về từ server (SSR).
- URL lạ trả 404 thật, kèm `noindex`.
- Redirect `/vi` → `/` và bỏ dấu `/` cuối URL đều đúng.
- Hreflang vi/en/x-default đối ứng đúng.

| # | Vấn đề | Mức | Bằng chứng | Cách sửa |
|---|---|---|---|---|
| T1 | Cả site render động: `cache-control: private, no-store`, `x-vercel-cache: MISS` | Cao | `layout.tsx:106` gọi `(await headers()).get("x-nonce")`. Nonce được sinh ở `src/proxy.ts:43,59`, nhưng chỉ dùng cho 3 thẻ Script GTM/GA. Thay đổi này đến từ commit `53eb9a8` | Bỏ nonce và `headers()`. Đưa CSP tĩnh (allowlist + `'unsafe-inline'`) vào `next.config.ts`. Hai phương án khác có trong `technical.md` |
| T2 | Function chạy ở `iad1` (US East) | Cao | `x-vercel-id: hkg1::iad1`, `vercel.json` không khai báo `regions`. Proxy còn gọi Sanity `postExists` cho mỗi URL bài viết | Đặt `regions: ["sin1"]`, và cache kết quả `postExists` |
| T3 | `/tin-tuc` và `/en/news` không có hreflang | Trung bình | Do thiết kế: `hreflangExcluded = new Set(["news"])` ở `src/lib/i18n/routes.ts:51` | Thêm `noindex` cho `/en/news` và bỏ khỏi sitemap, hoặc dịch bài sang tiếng Anh |
| T4 | Soft 404: `/tin-tuc?page=999` trả 200 kèm `index, follow` | Trung bình | Đã curl xác nhận | Gọi `notFound()` khi `page` vượt quá tổng số trang |
| T5 | robots.txt có dòng `Host:` không chuẩn; `next-sitemap` thừa | Trung bình | `robots.ts:13`; `next-sitemap.config.js` dùng tên miền không có www | Xoá dòng `Host:`, gỡ package `next-sitemap` và file config |
| T6 | `/tin-tuc` dùng `searchParams` nên luôn render động | Trung bình | | Phân trang theo segment (`/tin-tuc/trang/2`) hoặc dùng ISR |
| T7 | `http://dvdldaiduong.com` phải qua 2 lần redirect | Thấp | 308 rồi 301 | Gộp thành 1 redirect thẳng tới `https://www.` |
| T8 | CSP thiếu `base-uri`, `form-action`, `frame-ancestors` | Thấp | | Bổ sung khi viết lại CSP ở T1 |

## 3. Hiệu năng: 68/100 (ước lượng)

- **TTFB:** khi function đã "nóng" là 0,47–0,63s, trung vị trong lần crawl là 744 ms. Lần chạy nguội (cold start) lên tới 2,5s. Nếu sửa T1 + T2, các trang sẽ được phục vụ thẳng từ CDN, và LCP trên điện thoại nhiều khả năng giảm rõ.
- **Bundle:** JS khoảng 150 KB (brotli), CSS 15 KB. Ảnh LCP đã được preload.
- **GA4 bị nạp 2 lần** (vừa qua `gtag.js` vừa qua GTM, cả hai ở `layout.tsx`). Nên chỉ giữ GTM. *Mức: Trung bình.*
- **Ảnh hero:** đang dùng `q=90`, giảm xuống 75 để nhẹ hơn. *Mức: Thấp.*

## 4. On-page: 66/100

**Đã đạt:** mỗi trang đúng 1 H1, title là duy nhất, có meta description ở mọi trang.

| # | Vấn đề | Mức | Cách sửa |
|---|---|---|---|
| O1 | Trang chủ trùng ý định với `/thue-xe/du-lich-dak-lak`: H1 lần lượt là "Cho Thuê Xe Du Lịch Đắk Lắk - Xe 4 đến 45 Chỗ Có Tài Xế" và "Thuê Xe Du Lịch Đắk Lắk – Xe 4–45 Chỗ Có Tài Xế" | Cao | Xem đề xuất bên dưới |
| O3 | 18/18 bài blog có 0 link trong nội dung về `/thue-xe*`, `/bang-gia`, `/tour-dak-lak` | Cao | Bảng ánh xạ anchor ở `onpage.md` |
| O2 | 16 bài có title 70–106 ký tự, bị Google cắt | Trung bình | Thêm trường `seoTitle` trong Sanity, giữ ≤ 60 ký tự |
| O4 | 12 bài có meta description 163–197 ký tự; trang chủ chỉ 109 | Trung bình | Giữ trong khoảng 140–160 ký tự |
| O6 | Title `/bang-gia` và `/thue-xe/doanh-nghiep` thiếu "Buôn Ma Thuột"; trang 7 chỗ thiếu "có tài xế" | Trung bình | |
| O5/O7/O9 | Title và description các trang xe rập khuôn; heading dùng emoji; mẫu title vi và en không đồng nhất | Thấp | |

**Đề xuất cho trang chủ:**
- **Title:** `Thuê Xe Du Lịch Buôn Ma Thuột Có Tài Xế | Đại Dương Ban Mê` (59 ký tự)
- **H1:** `Thuê Xe Du Lịch Buôn Ma Thuột – Xe 4 Đến 45 Chỗ Có Tài Xế`
- **Meta description:** `Thuê xe du lịch Buôn Ma Thuột có tài xế: xe 4-45 chỗ và limousine, báo giá theo km hoặc theo ngày, đón tại sân bay. Gọi 0941 437 070 để nhận giá nhanh.`
- **`/thue-xe/du-lich-dak-lak`:** chuyển hướng sang các điểm đến (Buôn Đôn, Hồ Lắk, Dray Nur) để khác với trang chủ.

## 5. Nội dung: 66/100

**Đã đạt:** không có trang nội dung mỏng. Trang `/thue-xe` đã tăng từ 438 lên 1.632 từ. Các bài dài như Dray Nur, top-10, săn mây và food tour có nội dung cụ thể.

| # | Vấn đề | Mức |
|---|---|---|
| C2 | Không có tác giả có tên: cả 18 bài ghi "Đội ngũ DVDL", và `author` trong schema là Organization. Trang `/gioi-thieu` không nêu tên người, giấy phép kinh doanh vận tải hay mã số thuế. Ảnh xe là ảnh render của hãng | Cao |
| C3 | **Nội dung mâu thuẫn "xe tự lái":** ít nhất 7 bài quảng cáo thuê xe tự lái (top-10 nhắc 13 lần, Dray Nur 10 lần, camping có cả trong slug), trong khi chính sách ghi chỉ cho thuê có tài xế | Cao |
| C4 | Năm và thông tin đã cũ: bài Buôn Đôn ghi "2024" (giá vé 2024, mục cưỡi voi cần kiểm lại); nhiều H1/H2 còn ghi "2025"; không hiển thị "Cập nhật lần cuối"; không có bài mới từ 04/08/2026 | Cao |
| C5 | Hai bài `thue-xe-co-tai-xe` và `thue-xe-co-tai-xe-buon-ma-thuot` trùng ý định | Trung bình |
| C6 | Trang xe bản `/en` khoảng 500 từ, thiếu 3 mục so với bản vi | Trung bình |
| C8/C9 | Testimonial không kiểm chứng được; số năm kinh nghiệm trên `/gioi-thieu` tự mâu thuẫn | Trung bình |
| C10 | 6 bài đăng cùng ngày 24/02/2026 có dấu hiệu viết hàng loạt: nội dung chung chung, không có ảnh trong bài | Thấp–Trung bình |

## 6. Schema: 82/100

**Đã đạt:**
- JSON-LD hợp lệ, NAP khớp 100% giữa các trang.
- 18/18 bài Article có đủ các trường cần thiết.
- **Đã sửa so với lần trước:** Blog + ItemList, AboutPage và ContactPage (bản vi), giá trong Offer.

| # | Vấn đề | Mức |
|---|---|---|
| S-01 | **Không gắn `aggregateRating` hay `Review` lên doanh nghiệp.** Google coi review doanh nghiệp tự đăng trên site mình là self-serving, kể cả khi lấy từ Google. Khuyến nghị này *thay thế* khuyến nghị cũ "thêm aggregateRating". Có thể hiển thị review Google dạng widget, nhưng không gắn markup | Cao (chính sách) |
| S-02 | Node `#business` (RentalCarAgency) chỉ có ở trang chủ vi; các trang `/en` chỉ trỏ tới `@id` mà không khai báo node | Trung bình |
| S-03 | `/en/about`, `/en/contact`, `/en/news` thiếu AboutPage, ContactPage, Blog | Trung bình |
| S-04 | `/thue-xe/du-lich-dak-lak` (cả vi và en) thiếu BreadcrumbList | Trung bình |
| S-05 | 12 trang xe dùng AggregateOffer với `offerCount: 1`, sai (`car-rental/[slug]/page.tsx:56-80`) | Trung bình |
| S-09 | Giá xe 4 chỗ trong schema là 800k–1,5tr, nhưng FAQ ghi 900k–1,2tr | Thấp |

## 7. AI search (GEO): 80/100

**Đã đạt:**
- Cho phép mọi AI crawler; đã kiểm tra bằng user agent của GPTBot, ClaudeBot, PerplexityBot và Bingbot.
- Có `llms.txt`, `llms-full.txt` và `/en/llms.txt`.
- FAQ có giá cụ thể; trang 7 chỗ có khối tóm tắt 63 từ.

**Cần làm:**
- **Cao:** đoạn mở đầu `/bang-gia` không có con số nào.
- **Trung bình:** không hiển thị ngày cập nhật.
- **Trung bình:** `sameAs` còn mỏng (chưa có Zalo, YouTube, TikTok).
- **Trung bình:** chưa có video.
- Chưa xác minh Bing Webmaster Tools và IndexNow. Hai thứ này quan trọng với ChatGPT search và Copilot.

## 8. Local SEO (58/100) và trải nghiệm tìm kiếm (SXO)

**Đã đạt:**
- NAP nhất quán ở mọi nơi. Lỗi cũ (trang liên hệ thiếu số nhà) đã sửa.
- Có `tel:` và Zalo ở 4 vị trí.
- Bản đồ nhúng có place ID, toạ độ khớp với Google Business Profile.

**Cần làm:**
- **Cao:**
  - Chưa có nút viết review Google, chưa hiển thị review thật.
  - `sameAs` Google là URL tìm kiếm (còn TODO ở `page.tsx:119`).
  - Chưa có trang **đưa đón sân bay** (K1) và trang **tuyến liên tỉnh Tây Nguyên** (K2).
- **Trung bình:**
  - Giờ mở cửa mâu thuẫn: schema ghi 06–22, nội dung ghi "24/7".
  - `areaServed` chỉ có Buôn Ma Thuột và Đắk Lắk.
  - Email dùng Gmail.
  - Chưa đo được lượt bấm gọi hoặc Zalo.

**Citation nên đăng ký:** Bing Places, Apple Business Connect, Cốc Cốc Map, Trang Vàng, 1900.com.vn, TripAdvisor.

**SERP (theo WebSearch, chưa phải thứ hạng thật):**
- **Không thấy site** ở cả 4 từ khoá đã thử. Kết quả đầu bị chiếm bởi danh bạ, rao vặt (muaban, chotot, trangvang) và các bài top-list.
- Đối thủ chính: xethuedaklak.com (Anh Cường), Minh Vương, A Phong.
- Từ khoá "bảng giá thuê xe du lịch Đắk Lắk" gần như chưa có trang xe có tài xế nào chiếm. Đây là cơ hội dễ nhất.
- Kết quả tìm kiếm trộn lẫn xe tự lái và xe máy, nên cần ghi rõ "có tài xế, không tự lái" ngay đầu trang.

## 9. So với audit 2026-06-12

| Trạng thái | Mục |
|---|---|
| ✅ Đã sửa | HSTS; Permissions-Policy; địa chỉ trang liên hệ; Blog/ItemList schema; AboutPage và ContactPage (vi); giá trong Offer; `/thue-xe` không còn mỏng; thêm song ngữ và hreflang; sitemap tăng từ 32 lên 52 URL; trang 404 thật |
| ⚠️ Hồi quy mới | Render động và không cache (T1, do chuyển sang CSP nonce); function chạy ở `iad1` (T2) |
| ⏳ Vẫn còn | Thiếu review thật; `sameAs` Google; title blog dài (từ 1 bài lên 16 bài); email Gmail; không hiển thị ngày cập nhật |
| 🆕 Mới phát hiện | Trùng từ khoá giữa trang chủ và trang du lịch Đắk Lắk; blog không có internal link; nội dung "tự lái" mâu thuẫn; năm 2024/2025 lỗi thời; bản `/en` thiếu schema và nội dung; AggregateOffer sai; soft 404 ở phân trang; giờ mở cửa mâu thuẫn |
| ↩️ Rút lại khuyến nghị | "Thêm aggregateRating" (xem S-01) |

## 10. Cần chủ doanh nghiệp quyết định
1. **Có cho thuê xe tự lái không?** Câu trả lời quyết định cách sửa C3 cho 7+ bài viết.
2. **Giờ làm việc thật** là 06–22 hay 24/7?
3. **Ảnh thật:** chụp xe, tài xế, văn phòng và bãi xe.
4. **Người đứng tên** tác giả các bài viết.
5. **Giấy phép kinh doanh vận tải, mã số thuế** để đưa lên `/gioi-thieu`.
6. **Link Google Business Profile chuẩn (CID)** và quyền quản trị GBP.
7. **Dịch vụ có thật** cần xác nhận trước khi làm trang mới: đưa đón sân bay, tuyến liên tỉnh, xe cưới.
