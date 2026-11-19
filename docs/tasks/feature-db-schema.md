# feature/db-schema

## Spec

- Mục tiêu: Thiết lập tầng dữ liệu (Database Schema, ORM, Versioned Migrations, DB client) cho PostgreSQL.
- Phạm vi: Cấu hình Prisma ORM, định nghĩa schema cho 6 bảng chính (`users`, `libraries`, `sources`, `questions`, `attempts`, `attempt_answers`) và các bảng hỗ trợ Auth.js (`Account`, `Session`, `VerificationToken`); tạo initial migration có version; thiết lập Prisma Client singleton trong `src/lib/db/prisma.ts`; cập nhật scripts và CI env; viết unit test kiểm tra schema, types và integration.
- Không gồm: UI, API route nghiệp vụ, Google OAuth runtime, worker OCR.
- Nghiệm thu:
  - `prisma generate` thành công;
  - Initial migration `20261119180147_init_schema` được áp dụng vào PostgreSQL local thành công;
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều pass;
  - `docker compose --env-file .env.example config --quiet` pass;
  - e2e smoke tests (desktop & mobile) pass;
  - PR mở vào `dev` với nhãn `agent:agy`.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/db-schema
- Đã xong:
  - Cài đặt `@prisma/client@6.19.3` và `prisma@6.19.3` (locked exact).
  - Định nghĩa schema toàn diện trong `prisma/schema.prisma` với 6 bảng MVP và các model tương thích Auth.js.
  - Sinh và thực thi initial migration `20261119180147_init_schema` trên PostgreSQL local.
  - Thiết lập Prisma Client singleton tại `src/lib/db/prisma.ts`.
  - Bổ sung scripts `postinstall`, `db:generate`, `db:migrate`, `db:deploy` trong `package.json`.
  - Cập nhật CI workflow (`.github/workflows/ci.yml`) bổ sung `DATABASE_URL` trong `env`.
  - Viết unit test tại `src/lib/db/prisma.test.ts` (kiểm tra models, enums, raw query và rollback transaction).
  - Chạy toàn bộ test suites (`format:check`, `lint`, `typecheck`, `test` 5/5, `build`, `e2e` 2/2).
- Đang dở: Mở PR vào `dev` và chờ người điều hành hoặc Codex review.
- Test hiện tại:
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warnings).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (2 test files, 5 passed).
  - `npm run build`: PASS (Turbopack, route types OK).
  - `npm run test:e2e`: PASS (2 passed: desktop & mobile).
  - `docker compose --env-file .env.example config --quiet`: PASS.
- Lệnh đã chạy và kết quả quan trọng:
  - `npm install --save-exact @prisma/client@6.19.3`
  - `npm install --save-dev --save-exact prisma@6.19.3`
  - `npx prisma migrate dev --name init_schema`
  - `npm run format`
  - `npm test` & `npm run build`
- Quyết định đã chốt (và lý do):
  - Dùng Prisma v6.19.3: Tương thích cao nhất với Node 24, Next.js 16 App Router, TypeScript 6 và Auth.js Prisma adapter.
  - Tên bảng và cột dùng snake_case trong DB (`@map`), camelCase trong TypeScript code.
  - `postinstall` tự động gọi `prisma generate` đảm bảo mọi môi trường build/CI đều có types client ngay sau khi `npm ci`.
- Việc còn lại: Mở PR vào `dev`, chờ review và merge; sau đó tiến hành Bước 3 (`feature/auth-google`).
- Câu hỏi chưa giải quyết: Không có.

## Nhật ký bàn giao

- 2026-11-20 01:00 +07: agy khởi tạo branch `feature/db-schema` từ `dev` mới nhất (sau khi PR #1 bootstrap đã merge).
- 2026-11-20 01:04 +07: agy hoàn tất triển khai tầng DB, migration, client, test và CI verification. Sẵn sàng mở PR.
