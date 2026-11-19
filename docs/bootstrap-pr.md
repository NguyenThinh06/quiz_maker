# chore(bootstrap): initialize local app and CI

## Mục đích và thay đổi

Khởi tạo nền tảng Next.js App Router + TypeScript strict + Tailwind v4 để các
feature MVP tiếp theo có thể phát triển độc lập. Có trang chủ tiếng Việt,
`/api/health`, font self-host, ESLint/Prettier, Vitest, Playwright và CI.
Compose cung cấp Postgres và MinIO local; chưa có schema/auth/OCR/nghiệp vụ.

## Kiểm thử

- [x] `npm ci`
- [x] `npm run format:check`
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test` (1 unit test)
- [x] `npm run build`
- [x] `npm run test:e2e` (desktop/mobile)
- [x] `docker compose --env-file .env.example config --quiet`
- [x] README, spec, handoff và `.env.example` đã cập nhật.
- [x] Không commit `.env`, thông tin xác thực thật, node_modules hay build output.
- [x] `docker compose --env-file .env.example up -d --build --wait`:
      Postgres và MinIO healthy; SQL query thành công, MinIO health HTTP 200.
- [ ] CI trên GitHub: PR #1 đã mở, đang theo dõi kết quả.

Ảnh: [desktop](screenshots/bootstrap-desktop.png),
[mobile](screenshots/bootstrap-mobile.png).

## Rủi ro, migration và cấu hình

Không có migration. Health chỉ là liveness của web. Chưa kết nối DB/storage.
MinIO bản vá mới nhất phải build source, nên lần đầu khởi động cần mạng và thời
gian compile (lần kiểm thử đầu khoảng 4 phút cho MinIO).
Không deploy. Bộ lint Next hiện yêu cầu TypeScript 6 / ESLint 9; đã dùng stable
mới nhất trong phạm vi peer dependency tương thích, không ép cài peer lỗi.

Biến môi trường mới: xem toàn bộ `.env.example`; gồm URL web/auth,
PostgreSQL, MinIO/S3 và `CI`. Không chứa OAuth secret thực.

## Lệnh cài đặt và domain

```sh
npm install --save-exact next@latest react@latest react-dom@latest @fontsource/be-vietnam-pro@latest
npm install --save-dev --save-exact typescript@latest @types/node@24 @types/react@latest @types/react-dom@latest tailwindcss@latest @tailwindcss/postcss@latest eslint@latest eslint-config-next@latest prettier@latest vitest@latest @playwright/test@latest
npm install --save-dev --save-exact typescript@6.0.3
npm install --save-dev --save-exact eslint@9.39.5
npx playwright install chromium
```

Các bản chính xác đã khóa trong package-lock. Dependency phục vụ framework,
CSS, font local và các kiểm tra bắt buộc; chưa thêm thư viện nghiệp vụ/BoldKit.
Các domain dùng cho package/browser/source/documentation:
`registry.npmjs.org`, `cdn.playwright.dev`, `playwright.download.prss.microsoft.com`,
`github.com`, `api.github.com`, `raw.githubusercontent.com`, `nextjs.org`,
`playwright.dev`, `hub.docker.com`.
Docker build cần Docker Hub, `dl-cdn.alpinelinux.org`, `proxy.golang.org`,
`sum.golang.org` và GitHub; Docker build đã chạy thành công tại máy này.

## Review và merge

Base: `dev`; head: `chore/bootstrap`; nhãn: `agent:codex`.
Người điều hành hoặc agy review, squash merge sau khi CI xanh.
Codex chưa review hoặc merge PR của chính mình.
