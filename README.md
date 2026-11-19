# Quiz Maker

Web tạo và quản lý bài kiểm tra cho giáo viên. MVP dự kiến có đăng nhập Google,
thư viện câu hỏi, import PDF/ảnh và OCR tiếng Việt/Pháp, làm bài, kết quả và admin.

**Hiện tại: bootstrap.** Chỉ trang chủ và `GET /api/health` đã hoạt động. Health
là liveness của web, không kiểm tra DB/MinIO. Chưa có đăng nhập hay nghiệp vụ.
Không deploy trong giai đoạn này. Kế hoạch đầy đủ: [docs/plan.md](docs/plan.md).

## Chạy local

Yêu cầu Node.js 24 LTS (xem `.nvmrc`), npm, Docker Desktop/Compose v2.

```powershell
Copy-Item .env.example .env
npm ci
docker compose up -d
npm run dev
```

macOS/Linux: dùng `cp .env.example .env`. Mở địa chỉ trong `NEXT_PUBLIC_APP_URL`
(ví dụ local `http://localhost:3000`). Next tự đọc `.env`; không commit file này.
Các thông tin đăng nhập trong ví dụ chỉ dành cho local.

```sh
docker compose ps
docker compose logs postgres minio
docker compose down
```

`down` giữ dữ liệu trong volume. PostgreSQL dùng volume tại `/var/lib/postgresql`
theo layout image 18. MinIO console tại cổng `MINIO_CONSOLE_PORT`, đăng nhập bằng
`MINIO_ROOT_USER`/`MINIO_ROOT_PASSWORD`. Tạo bucket tên `S3_BUCKET` qua console
khi bắt đầu task upload; bootstrap chưa tự tạo bucket hay chạy migration.
Hai dịch vụ chỉ bind loopback. Đổi cổng host nếu máy đã có dịch vụ dùng cổng đó.

## Cấu hình

Tất cả biến được liệt kê trong `.env.example`:

| Nhóm    | Biến                                                                                                       | Ý nghĩa                              |
| ------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Web     | `NEXT_PUBLIC_APP_URL`, `AUTH_URL`                                                                          | Địa chỉ web và callback auth dự kiến |
| DB      | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `DATABASE_URL`                       | Compose và kết nối DB dự kiến        |
| Storage | `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`, `MINIO_API_PORT`, `MINIO_CONSOLE_PORT`                           | MinIO local                          |
| S3      | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE` | Cấu hình cho task upload sau         |
| Test    | `CI`                                                                                                       | GitHub tự đặt; tùy chọn ở local      |

Nếu đổi cổng/tài khoản DB hoặc MinIO, cập nhật URL và cấu hình S3 tương ứng.
Đổi public URL không tự đổi cổng lắng nghe Next: dùng `npm run dev -- --port <port>`.
Google OAuth credentials, secret Auth.js và cấu hình hàng đợi/OCR sẽ được thêm
trong task tương ứng. Sau này đổi domain cần đổi các URL và Google redirect URI.

## Kiểm thử

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
```

E2E dùng production build, khởi động/dừng server tự động, chạy desktop và mobile.
Cấu hình Playwright không tự đọc `.env`; export địa chỉ trước khi chạy:

```powershell
$env:NEXT_PUBLIC_APP_URL = 'http://localhost:3000'
npm run test:e2e
```

macOS/Linux: `NEXT_PUBLIC_APP_URL=http://localhost:3000 npm run test:e2e`.
Cổng này phải trống; test chỉ chấp nhận HTTP loopback để không tác động server khác.
Ảnh smoke test lưu tại `docs/screenshots/`; trace lỗi tại `test-results/`.
CI chạy format, lint, typecheck, unit, build, kiểm tra Compose trên mọi PR vào
dev/main; thêm e2e Chromium trên PR vào main. Chỉ dùng GitHub-hosted Ubuntu.

## Stack và ranh giới

Phiên bản chính xác được khóa trong `package.json` và `package-lock.json`, chọn
từ npm stable tại lúc bootstrap: Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3,
Tailwind CSS 4.3.5, ESLint 9.39.5, Prettier 3.10.1, Vitest 5.1.1,
Playwright 1.65.1. Font Be Vietnam Pro self-host qua `@fontsource` để build không
phụ thuộc Google Fonts. TypeScript 7 và ESLint 10 đã có bản stable nhưng các
plugin lint của Next chưa hỗ trợ đầy đủ; dùng bản stable mới nhất tương thích
peer dependencies thay vì bỏ qua kiểm tra tương thích.
Không cài dependency cho tính năng chưa dùng.

`src/app` chứa route/UI; `tests/e2e` chứa smoke test. Các lớp service/data/worker
sẽ được thêm theo spec, không gọi DB trực tiếp từ component.
Bootstrap chưa cài BoldKit: task `feature/ui-theme` sẽ làm registry dry-run,
component và theme neobrutalism đầy đủ. Trang chờ chỉ dùng CSS nền tảng.

Docker: PostgreSQL 18.7 Alpine và MinIO `RELEASE.2025-10-15T17-29-55Z`.
Theo [hướng dẫn release MinIO](https://github.com/minio/minio/releases/tag/RELEASE.2025-10-15T17-29-55Z),
bản vá mới nhất cần build từ source. Compose dùng `docker/minio.Dockerfile`
(Go 1.26, Alpine 3.24), lần khởi động đầu cần tải source và biên dịch.
Không dùng image MinIO cũ trước bản vá. Tag PostgreSQL và layout volume theo
[image chính thức](https://hub.docker.com/_/postgres).
Chưa có worker OCR: FastAPI, Tesseract `vie`/`fra`
và hàng đợi sẽ được triển khai trong `feature/ocr-worker`; chưa có lệnh worker
khả dụng. Không xem bootstrap là MVP hoàn chỉnh.

## Quy trình đóng góp

Đọc `AGENTS.md` và spec task. Mỗi task có owner, nhánh riêng từ dev, PR vào dev;
người điều hành hoặc agent khác review và merge. Không tự merge, không đẩy mã
ứng dụng thẳng main/dev. Đề nghị bật branch protection theo kế hoạch.
Repo ban đầu trống; cần mốc khởi tạo trước khi GitHub cho phép PR vào dev.
