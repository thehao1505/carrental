# Kế hoạch: trang quản trị /admin (CMS + CRM) thay Sanity

Ngày lập: 2026-12-09

## Hiện trạng
- Sanity chỉ dùng cho bài viết tin tức: 18 bài, nội dung chỉ có `block` và `image`.
  Đọc ở: `news/content.{vi,en}.tsx`, `news/[slug]/content.vi.tsx`, `features/trang-chu/news-section.tsx`,
  `sitemap.ts`, `llms.txt`, `llms-full.txt`, `proxy.ts` (qua `src/sanity/post-slugs.ts`).
- Đơn đặt xe (`api/booking`) và form liên hệ (`api/contact`) chỉ gửi Gmail, không lưu ở đâu cả.

## Công nghệ
| Thành phần | Chọn |
|---|---|
| Cơ sở dữ liệu | Neon Postgres (Vercel Marketplace, Singapore) |
| Đọc/ghi dữ liệu | Drizzle ORM + drizzle-kit để cập nhật cấu trúc bảng |
| Lưu ảnh | Vercel Blob |
| Đăng nhập | Mật khẩu băm bcrypt + cookie phiên có ký (jose), quyền `admin` / `staff` |
| Soạn bài | Tiptap (lưu JSON) |
| Cập nhật trang | `revalidateTag("posts")` khi lưu bài |

## Dữ liệu
- `users`: id, email, tên, mật khẩu đã băm, quyền
- `customers`: id, tên, SĐT (duy nhất, đã chuẩn hóa), email, ngôn ngữ, ghi chú
- `leads`: id, customer_id, nguồn (booking|contact), ngôn ngữ, loại xe, ngày đi/về, giờ đi, số khách, km,
  giá ước tính min/max, giá đã báo, lộ trình (jsonb), ghi chú của khách, trạng thái, người phụ trách, trang khách gửi từ
- `lead_activities`: id, lead_id, user_id, loại (gọi|zalo|ghi chú|đổi trạng thái), nội dung, thời gian
- `posts`: id, slug (duy nhất), tiêu đề, tóm tắt, ảnh + alt, nội dung (jsonb), danh mục, trạng thái (nháp|đã đăng),
  published_at, updated_at

Trạng thái đơn: Mới → Đã liên hệ → Đã báo giá → Đã chốt → Hoàn thành / Hủy

## Lộ trình

### Giai đoạn 0: Nền tảng (1–2 ngày)
- Tạo database, cài Drizzle, viết schema, tạo bảng
- Đăng nhập, giới hạn số lần đăng nhập sai, kiểm tra quyền trong mọi thao tác ghi dữ liệu
- Bố cục `/admin`: `noindex`, chặn trong `robots.ts`, không đưa vào sitemap, `proxy.ts` bỏ qua phần đổi ngôn ngữ

### Giai đoạn 1: CRM (3–4 ngày)
- `api/booking` và `api/contact`: lưu vào database trước, rồi mới gửi mail. Mail lỗi thì đơn vẫn được giữ.
- Danh sách đơn: lọc theo trạng thái và ngày, có dạng bảng và dạng cột kéo thả (@dnd-kit đã có sẵn)
- Chi tiết đơn: thông tin khách, lộ trình, bản đồ, nút gọi hoặc nhắn Zalo một chạm, giá ước tính so với giá báo, nhật ký
- Trang khách hàng: lịch sử các chuyến theo SĐT
- Email thông báo giữ như cũ, thêm link đến đơn trong admin

### Giai đoạn 2: CMS (3–4 ngày)
- Trình soạn bài Tiptap, tải ảnh lên Blob, lưu nháp, xem trước, lên lịch đăng
- Script chuyển 18 bài cũ: đổi nội dung từ Portable Text sang Tiptap JSON, tải ảnh từ Sanity sang Blob
- Thay toàn bộ `client.fetch(GROQ)` bằng `getPosts`, `getPostBySlug`, `getPostSlugs`…
- Giữ nguyên slug, `publishedAt` và ngày cập nhật. So sánh sitemap trước và sau khi chuyển.

### Giai đoạn 3: Chuyển hẳn sang hệ thống mới (nửa ngày)
- Gỡ `next-sanity` và `@sanity/image-url`, xóa `src/sanity/`, bỏ `cdn.sanity.io` khỏi `next.config`
- Giữ dự án Sanity ở chế độ chỉ đọc khoảng 1 tháng để dự phòng

### Giai đoạn 4: Bổ sung (tùy chọn)
- Bảng thống kê: số đơn theo tuần, tỷ lệ chốt, đơn đến từ trang nào
- Lịch chuyến, xuất CSV, thông báo qua Telegram hoặc Zalo OA

## Rủi ro
- Dữ liệu cá nhân của khách: cập nhật trang chính sách bảo mật theo Nghị định 13/2023
- SEO khi chuyển bài: slug và ngày tháng phải giữ đúng như cũ
- Tải ảnh lên chỉ dành cho người đã đăng nhập, giới hạn dung lượng và loại file

## Phạm vi đã chốt (2026-12-09)
- Bản cơ bản: chưa phân quyền (mọi tài khoản ngang nhau), chưa quản lý tài xế và xe.

## Tiến độ
- [x] Giai đoạn 0: Drizzle + Neon (máy local dùng PGlite, không cần cài gì), đăng nhập, `/admin` được chặn ở proxy + robots
- [x] Giai đoạn 1: đơn được lưu trước khi gửi mail, danh sách đơn, chi tiết đơn, trạng thái, giá báo, nhật ký, khách hàng
- [x] Giai đoạn 2: trình soạn Tiptap, tải ảnh lên, nháp và hẹn giờ, script chuyển bài (đã chạy thử local: 18 bài, 40 ảnh, nội dung khớp web thật)
- [x] Giai đoạn 3 (code): đã gỡ `next-sanity` và `@sanity/image-url`
- [ ] Deploy lên production (các bước bên dưới)
- [ ] Bỏ `cdn.sanity.io` khỏi `next.config.ts` sau khi chắc chắn mọi ảnh đã nằm trên Blob
- [ ] Cập nhật Chính sách bảo mật: web giờ lưu thông tin khách (Nghị định 13/2023)

## Dùng Supabase thay Neon
Code tự nhận loại database: URL có `neon.tech` thì dùng driver của Neon, còn lại (Supabase) dùng `postgres-js`.
1. supabase.com → New project, chọn vùng **Southeast Asia (Singapore)**, đặt mật khẩu database.
2. Bấm **Connect** → copy 2 chuỗi:
   - **Transaction pooler** (cổng 6543) → biến `DATABASE_URL` trên Vercel (Production + Preview)
   - **Session pooler** (cổng 5432) → chỉ dùng một lần để chạy `npm run db:migrate`
3. Ảnh vẫn để trên Vercel Blob (Storage → Blob → Connect), không cần Supabase Storage.
4. Gói Free: 500 MB database. Project sẽ bị tạm dừng nếu không có truy cập nào trong 7 ngày; web có khách vào thường xuyên thì không bị.

## Các bước deploy (Neon)
1. Vercel → Storage → tạo **Neon Postgres** (chọn vùng Singapore) và **Blob**, rồi gắn vào project.
   Vercel sẽ tự thêm `DATABASE_URL` và `BLOB_READ_WRITE_TOKEN`.
2. Thêm biến `AUTH_SECRET` (chuỗi ngẫu nhiên, tạo bằng `openssl rand -base64 32`) cho Production và Preview.
3. Trên máy: `vercel env pull .env.production.local`, sau đó chạy lần lượt
   - `DATABASE_URL=... npm run db:migrate`
   - `DATABASE_URL=... BLOB_READ_WRITE_TOKEN=... npm run posts:import-sanity`
   - `DATABASE_URL=... npm run admin:user -- email@cua-ban "Tên"`
4. Deploy. Kiểm tra `/tin-tuc`, một bài bất kỳ, `/sitemap.xml`, đăng nhập `/admin`, gửi thử một đơn.
5. Giữ dự án Sanity khoảng 1 tháng để dự phòng, sau đó xóa.

## Lệnh hay dùng
- `npm run dev`: không có `DATABASE_URL` thì tự dùng PGlite trong `.data/pglite`
- `npm run db:generate`: tạo file migration sau khi sửa `src/db/schema.ts`
- `npm run admin:user -- <email> "<tên>"`: tạo tài khoản hoặc đặt lại mật khẩu
- Với PGlite, phải tắt `npm run dev` trước khi chạy script (hai tiến trình không dùng chung được)
