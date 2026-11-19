# feat(auth): configure Auth.js with Google provider, session roles, and route middleware

## Mục đích và thay đổi

Thiết lập hệ thống xác thực Auth.js (NextAuth v5) và phân quyền cho dự án Quiz Maker theo đúng yêu cầu Bước 3/12 trong `docs/plan.md`.

Các thay đổi chính:

- Cài đặt `next-auth@5.0.0-beta.32` và `@auth/prisma-adapter@2.11.3`.
- Cấu hình Auth.js tại `src/lib/auth/auth.ts`:
  - Dùng PrismaAdapter kết nối database PostgreSQL.
  - Cấu hình provider Google OAuth.
  - JWT & Session callbacks bổ sung `id`, `role` (`USER` | `ADMIN`), và `isBlocked` vào session user.
- Route handler API tại `src/app/api/auth/[...nextauth]/route.ts`.
- Phân quyền & bảo vệ route:
  - `src/lib/auth/access-control.ts`: logic kiểm tra quyền theo pathname và user state.
  - `src/middleware.ts`: middleware chặn truy cập chưa đăng nhập (`/dashboard/*`, `/library/*`, `/quiz/*`), yêu cầu quyền admin (`/admin/*`), và chuyển hướng người dùng bị khóa (`/blocked`).
- Type declarations mở rộng: `src/types/next-auth.d.ts`.
- Unit tests: `src/lib/auth/access-control.test.ts` (8 test cases kiểm tra đầy đủ các kịch bản phân quyền).
- Cập nhật `.env.example` và `.github/workflows/ci.yml`.

## Kiểm thử

- [x] `npm run format:check`
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test` (13 passed across 3 test files)
- [x] `npm run build` (Next.js build success)
- [x] `npm run test:e2e` (desktop & mobile passed)
- [x] `docker compose --env-file .env.example config --quiet`

## Rủi ro, migration và cấu hình

- Không có DB migration mới (các bảng `accounts`, `sessions`, `verification_tokens` đã được chuẩn bị từ Bước 2 `feature/db-schema`).
- Biến môi trường mới:
  - `AUTH_SECRET`: Secret cho JWT và session signing.
  - `AUTH_GOOGLE_ID`: Google OAuth Client ID.
  - `AUTH_GOOGLE_SECRET`: Google OAuth Client Secret.
- Đã được cập nhật mẫu vào `.env.example`. Không có secret thật nào được commit.

## Lệnh cài đặt và domain

```sh
npm install --save-exact next-auth@5.0.0-beta.32 @auth/prisma-adapter@2.11.3
```

Domain sử dụng: `registry.npmjs.org`.

## Review và merge

- Base: `dev`
- Head: `feature/auth-google`
- Nhãn: `agent:agy`
- Người điều hành hoặc Codex review trước khi squash merge vào `dev`.
