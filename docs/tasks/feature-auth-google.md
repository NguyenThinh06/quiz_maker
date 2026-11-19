# feature/auth-google

## Spec

- Mục tiêu: Thiết lập hệ thống xác thực Auth.js (NextAuth v5) với Google Provider, quản lý session, phân quyền vai trò `user`/`admin`, và middleware bảo vệ route.
- Phạm vi:
  - Cài đặt `next-auth@5.0.0-beta.32` và `@auth/prisma-adapter@2.11.3` (locked exact).
  - Cấu hình Auth.js tại `src/lib/auth/auth.ts` sử dụng PrismaAdapter và Google Provider.
  - Callback JWT & Session bổ sung `id`, `role` (`USER` | `ADMIN`), và `isBlocked` vào session user.
  - Route handlers tại `src/app/api/auth/[...nextauth]/route.ts`.
  - Logic phân quyền và bảo vệ route tại `src/lib/auth/access-control.ts` và `src/middleware.ts`.
  - Cập nhật `.env.example` và `.github/workflows/ci.yml` với `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`.
  - Khai báo type mở rộng cho Session và JWT trong `src/types/next-auth.d.ts`.
  - Unit tests cho access control và middleware logic (`src/lib/auth/access-control.test.ts`).
- Không gồm: UI form/theme (làm ở `ui-theme`), nghiệp vụ thư viện hay câu hỏi.
- Nghiệm thu:
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều pass;
  - e2e smoke tests tiếp tục pass;
  - PR mở vào `dev` với nhãn `agent:agy`.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/auth-google
- Đã xong:
  - Cài đặt `next-auth@5.0.0-beta.32` và `@auth/prisma-adapter@2.11.3`.
  - Khởi tạo Auth.js config tại `src/lib/auth/auth.ts` với PrismaAdapter, JWT strategy, Google provider, JWT & session callbacks.
  - Tạo route handler `src/app/api/auth/[...nextauth]/route.ts`.
  - Triển khai `src/lib/auth/access-control.ts` và `src/middleware.ts` kiểm tra phân quyền routes (`/admin/*`, `/dashboard/*`, `/library/*`, `/quiz/*`, `/blocked`).
  - Viết 8 unit tests tại `src/lib/auth/access-control.test.ts` (100% pass).
  - Khai báo types mở rộng trong `src/types/next-auth.d.ts`.
  - Cập nhật `.env.example` và `.github/workflows/ci.yml`.
  - Chạy full check suite: format (pass), lint (pass), typecheck (pass), test (13/13 pass across 3 files), build (pass), e2e (pass), compose config (pass).
- Đang dở: Mở PR vào `dev` và chờ review/merge.
- Test hiện tại:
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warning).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (3 files, 13 passed).
  - `npm run build`: PASS (Next.js 16 App Router).
  - `npm run test:e2e`: PASS (2 passed: desktop/mobile).
  - `docker compose --env-file .env.example config --quiet`: PASS.
- Quyết định đã chốt:
  - Tách logic phân quyền vào `access-control.ts` để unit test nhanh chóng không phụ thuộc HTTP runtime.
  - Sử dụng JWT session strategy giúp middleware kiểm tra role và blocked status hiệu năng cao.
- Việc còn lại: Mở PR vào `dev`, chờ review và merge để tiếp tục Bước 4 (`feature/ui-theme`).
- Câu hỏi chưa giải quyết: Không có.

## Nhật ký bàn giao

- 2026-11-20 01:08 +07: agy khởi tạo branch `feature/auth-google` từ `dev` (sau khi PR #2 `feature/db-schema` đã merge).
- 2026-11-20 01:10 +07: agy hoàn tất triển khai Auth.js, middleware, access control và test suite. Sẵn sàng mở PR.
