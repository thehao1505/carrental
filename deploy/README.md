# Production: Oracle VPS

Site chạy trên VPS Oracle Cloud (ap-kulai-2, Malaysia), ARM64, `ubuntu@149.118.150.92`,
SSH key `~/.ssh/app-server-oracle-kulai.key`. Database vẫn là Supabase (Tokyo).

- `app`: Next.js standalone (Dockerfile), chỉ mở trong mạng Docker.
- `caddy`: HTTPS tự động (Let's Encrypt), chuyển `dvdldaiduong.com` → `www`.
  Bind vào IP nội bộ `10.0.0.250` vì tailscaled đã giữ cổng 443 trên IP tailnet.

## Deploy (CI/CD)

1. Mở PR → GitHub Actions chạy job `verify` (lint + typecheck, `.github/workflows/ci.yml`).
2. Merge vào `main` → CI chạy lại trên commit merge.
3. VPS tự kiểm tra `main` mỗi phút (`carrental-deploy.timer` → `deploy/vps-deploy.sh`).
   Có commit mới và `verify` xanh thì build image (~3–4 phút), chạy container mới,
   chờ healthcheck. Không healthy thì tự quay lại image và commit trước.

Commit có CI đỏ hoặc deploy lỗi bị bỏ qua cho tới commit tiếp theo.
Ép deploy ngay (bỏ qua CI): `scripts/deploy-vps.sh` từ máy local.

Xem log deploy trên VPS:

```sh
journalctl -u carrental-deploy -n 50 --no-pager
cat /srv/carrental-data/deployed-sha
```

Trang tĩnh được dựng lúc build từ DB production.

## Trên VPS

| Đường dẫn | Nội dung |
| --- | --- |
| `/srv/carrental` | bản clone git của repo, bị `git reset --hard` về commit được deploy |
| `/srv/carrental/deploy/app.env` | bí mật: DATABASE_URL, EMAIL_*, ADMIN_EMAIL, AUTH_SECRET, MCP_TOKEN (chmod 600, không có trong git) |
| `/srv/carrental-data/uploads` | ảnh tải lên từ /admin hoặc MCP, phục vụ ở `/uploads/<tên>` (uid 1001) |
| `/srv/carrental-data/caddy` | chứng chỉ TLS |

```sh
cd /srv/carrental/deploy
docker compose ps
docker compose logs -f app
docker compose up -d app        # sau khi sửa app.env
```

Cài timer (đã làm, chỉ cần khi dựng lại VPS):

```sh
sudo cp /srv/carrental/deploy/carrental-deploy.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now carrental-deploy.timer
```

Sao lưu ảnh: `/srv/carrental-data/uploads` chỉ có trên VPS này, nên sao lưu định kỳ.

## Mạng

- Oracle Cloud Security List của subnet phải cho vào TCP 80, 443 (và UDP 443) từ 0.0.0.0/0.
- DNS (PA Vietnam): `A @` và `A www` → `149.118.150.92`.
- Không có header vị trí như trên Vercel; cột country/region/city của lượt truy cập để trống
  trừ khi đặt Cloudflare phía trước (src/lib/visits/request.ts đọc sẵn `cf-ipcountry`).
