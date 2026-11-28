# Xem gì hôm nay

Web tổng hợp lịch thi đấu, kết quả và bảng xếp hạng bóng đá theo giờ Việt Nam.
Chạy hoàn toàn trên Cloudflare gói miễn phí, dữ liệu từ [football-data.org](https://www.football-data.org/) gói Free: Ngoại hạng Anh, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, Euro, World Cup.

## Cách hoạt động

- Một Worker duy nhất (`src/worker.ts`) vừa phục vụ web Astro, vừa chạy cron mỗi phút.
- Mỗi phút: gọi `/v4/matches` 1 lần (trận hôm qua → ngày mai), chỉ ghi vào D1 những trận có thay đổi.
- 20:00–20:08 UTC (3h sáng giờ VN): mỗi phút lấy thêm bảng xếp hạng của 1 giải, phút 20:08 lấy lịch 10 ngày tới.
  Tối đa 2 request/phút, dưới giới hạn 10 request/phút của gói Free.
- Kết quả từng lần đồng bộ được ghi vào bảng `sync_runs` (giữ 7 ngày).
- Trang chủ tự cập nhật tỉ số mỗi 60 giây qua `/api/matches`.
- Giao diện: Tailwind CSS v4 + component shadcn/ui (React island trong Astro), tự theo chế độ sáng/tối của máy.
- Đội yêu thích: bấm ngôi sao cạnh tên đội, danh sách lưu trong `localStorage` của trình duyệt (không cần đăng nhập).
  Trang chủ có mục "Đội yêu thích" ở trên cùng, trang `/doi-yeu-thich` có lịch và kết quả các đội đó.

| Đường dẫn | Nội dung |
| --- | --- |
| `/` , `/?d=2026-11-29` | Trận trong ngày (giờ VN), nhóm theo giải |
| `/giai/ngoai-hang-anh` | Lịch, kết quả gần đây, bảng xếp hạng của một giải |
| `/doi-yeu-thich` | Lịch và kết quả của các đội đã đánh dấu |
| `/api/matches?d=…` | JSON các trận trong ngày |
| `/api/teams?ids=57,86` | JSON trận sắp đá và kết quả của các đội |
| `POST /admin/sync?task=all` | Nạp dữ liệu thủ công (cần `ADMIN_TOKEN`) |

## Cài đặt lần đầu

Cần Node.js 22+ và tài khoản Cloudflare.

```bash
npm install
npx wrangler login

# 1. Tạo database, rồi chép database_id in ra vào wrangler.jsonc
npx wrangler d1 create xemgihomnay

# 2. Tạo bảng
npm run db:migrate:remote

# 3. Đặt secret (token lấy ở https://www.football-data.org/client/register)
npx wrangler secret put FOOTBALL_DATA_TOKEN
npx wrangler secret put ADMIN_TOKEN   # chuỗi bí mật tuỳ ý, dùng cho /admin/sync

# 4. Deploy
npm run deploy

# 5. Nạp dữ liệu lần đầu (mất khoảng 1,5 phút), khỏi chờ tới 3h sáng
curl -X POST -H "Authorization: Bearer <ADMIN_TOKEN>" https://xemgihomnay.<tài-khoản>.workers.dev/admin/sync?task=all
```

## Chạy ở máy

```bash
cp .dev.vars.example .dev.vars        # điền token
npm run db:migrate:local
npm run preview                        # build rồi chạy wrangler dev ở http://localhost:8787
curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=*+*+*+*+*"   # chạy thử cron
```

`npm run dev` (astro dev) cũng chạy được để sửa giao diện, nhưng cron chỉ chạy qua `npm run preview`.

Kiểm tra: `npm test` (test giờ VN và lịch cron) và `npm run typecheck`.

## Ghi chú

- Gói Free trả tỉ số trễ vài phút; gói "Free w/ Livescores" (12 EUR/tháng) bỏ độ trễ mà không cần sửa code.
- Giờ lưu trong database là UTC; chuyển sang giờ VN ở `src/lib/time.ts`.
- Danh sách giải, tên tiếng Việt và thứ tự hiển thị ở `src/lib/competitions.ts`.

Thêm component shadcn khác: `npx shadcn@latest add <tên>` (đã có sẵn `components.json`).
