# chore/bootstrap

## Spec

- Mục tiêu: nền tảng chạy local và CI; chưa triển khai sản phẩm.
- Phạm vi: cấu hình project Next.js App Router, TypeScript strict, Tailwind v4,
  ESLint, Prettier, Vitest, Playwright; trang chủ và `/api/health`;
  Docker Compose PostgreSQL và MinIO; `.env.example`, README, AGENTS,
  workflow CI và tài liệu bootstrap. Được sửa package.json và globals.css.
- Không gồm: DB schema, Google Auth, theme/component BoldKit, nghiệp vụ, OCR.
- Nghiệm thu: install, format, lint, typecheck, unit, build và e2e smoke pass;
  Compose hợp lệ; PR vào dev, có ảnh desktop/mobile, không tự merge.
- Người điều hành đã cho phép tạo spec và khởi tạo repo ngày 2026-11-20.

## Trạng thái

- Agent hiện tại: codex
- Nhánh: chore/bootstrap
- Đã xong: nền tảng Next/TS/Tailwind, trang chủ, health, bộ test, CI,
  Compose, env example, README, AGENTS và ảnh desktop/mobile.
- Đang dở: theo dõi CI, chờ người điều hành hoặc agy review và merge.
- PR: https://github.com/NguyenThinh06/quiz_maker/pull/1 (nhãn agent:codex).
- Test hiện tại: npm ci, format, lint, typecheck, unit (1), build,
  e2e Chromium desktop/mobile (2) và Compose config đều pass.
  Docker build/up --wait pass; Postgres/MinIO healthy, SQL query thành công,
  MinIO health trả HTTP 200. Hai dịch vụ đang chạy với env example local.
- Lệnh đã chạy: git status, git branch -a, git log --oneline -20;
  git ls-remote; npm view để chọn phiên bản stable hiện hành.
- Quyết định: Node 24 LTS cho CI; npm và lockfile; health là liveness,
  không giả lập kiểm tra DB/storage. Chỉ trang chờ, chưa mở luồng nghiệp vụ.
- Việc còn lại: chờ CI và người điều hành merge; chưa bắt đầu db-schema.
- Câu hỏi chưa giải quyết: không có; CI đang được theo dõi.

## Trạng thái publish

Người điều hành đã đăng nhập Git. Vì GCM lưu nhiều tài khoản, repo được cấu hình
credential username NguyenThinh06 ở phạm vi local. Đã xác nhận remote trống,
push mốc rỗng dev, fetch/merge origin/dev (already up to date), rồi push bootstrap:

```sh
git push origin dev
git push -u origin chore/bootstrap
```

Nhánh dev chỉ trỏ tới commit rỗng khởi tạo, không có mã ứng dụng.
Không push nhánh bootstrap vào dev/main và không force push. Sau PR bootstrap
phải chờ người điều hành merge; chưa bắt đầu db-schema khi bootstrap chưa tích hợp vào dev.

## Nhật ký bàn giao

- 2026-11-20: codex nhận task mới theo xác nhận của người điều hành.
- 2026-11-20 00:44 +07: codex hoàn tất bootstrap local và runtime Compose.
  Commit ứng dụng: bf38190. Push mốc dev thất bại vì Git chưa xác thực;
  chưa có thay đổi remote, PR hay CI. Đã gửi yêu cầu đăng nhập cho người điều hành.
- 2026-11-20 00:49 +07: codex đã publish dev (mốc rỗng), chore/bootstrap và mở
  PR #1 vào dev, nhãn agent:codex. Chưa tự review/merge; đang theo dõi CI.
