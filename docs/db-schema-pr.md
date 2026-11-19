# feat(db): configure Prisma ORM, models, and initial migration

## Mục đích và thay đổi

Thiết lập tầng cơ sở dữ liệu PostgreSQL cho dự án Quiz Maker bằng Prisma ORM theo đúng yêu cầu Bước 2/12 trong `docs/plan.md`.

Các thay đổi chính:

- Thêm `prisma` và `@prisma/client` (v6.19.3).
- Định nghĩa schema `prisma/schema.prisma` gồm:
  - 6 bảng MVP: `users`, `libraries`, `sources`, `questions`, `attempts`, `attempt_answers`.
  - Các bảng hỗ trợ Auth.js: `accounts`, `sessions`, `verification_tokens`.
  - Enums: `Role` (`USER`, `ADMIN`), `SourceStatus` (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`), `QuestionType` (`MULTIPLE_CHOICE`, `TRUE_FALSE`).
- Initial migration có version: `prisma/migrations/20261119180147_init_schema/migration.sql`.
- Client singleton tại `src/lib/db/prisma.ts`.
- Scripts npm: `postinstall`, `db:generate`, `db:migrate`, `db:deploy`.
- CI workflow: thêm `DATABASE_URL` vào biến môi trường chạy checks.
- Unit test: `src/lib/db/prisma.test.ts` kiểm tra client models, enums, raw SQL query và transaction rollback.

## Kiểm thử

- [x] `npm run format:check`
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test` (5 tests passed across 2 files)
- [x] `npm run build` (Next.js build success)
- [x] `npm run test:e2e` (desktop & mobile passed)
- [x] `docker compose --env-file .env.example config --quiet`
- [x] Migration chạy thành công trên PostgreSQL local: bảng và quan hệ được tạo đầy đủ.

## Rủi ro, migration và cấu hình

- Migration: `20261119180147_init_schema` tạo mới các bảng, không phá vỡ dữ liệu cũ.
- Biến môi trường: Sử dụng `DATABASE_URL` đã có trong `.env.example`.
- Không có secret nào được commit.

## Lệnh cài đặt và domain

```sh
npm install --save-exact @prisma/client@6.19.3
npm install --save-dev --save-exact prisma@6.19.3
```

Domain sử dụng: `registry.npmjs.org`.

## Review và merge

- Base: `dev`
- Head: `feature/db-schema`
- Nhãn: `agent:agy`
- Người điều hành hoặc Codex review trước khi squash merge vào `dev`.
