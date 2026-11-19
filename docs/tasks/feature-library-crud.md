# feature/library-crud

## Spec

- Mục tiêu: Xây dựng Dashboard và tính năng quản lý thư viện bài kiểm tra (tạo, xem, sửa, xóa, tìm kiếm, sắp xếp) với xác thực quyền sở hữu server-side và giao diện Neobrutalism.
- Phạm vi:
  - Cài đặt `zod@3.24.2` cho schema validation ranh giới.
  - Định nghĩa Zod schemas tại `src/lib/validations/library.ts` (`createLibrarySchema`, `updateLibrarySchema`, `libraryQuerySchema`).
  - Thiết kế service layer tại `src/services/library.service.ts` tách biệt truy xuất dữ liệu, use-case và kiểm tra quyền sở hữu (`ForbiddenError`, `NotFoundError`).
  - Xây dựng API routes:
    - `src/app/api/libraries/route.ts` (GET danh sách thư viện người dùng, POST tạo thư viện).
    - `src/app/api/libraries/[id]/route.ts` (GET chi tiết, PATCH cập nhật, DELETE xóa thư viện).
  - Giao diện Dashboard tại `src/app/dashboard/page.tsx` và `src/components/dashboard/dashboard-client.tsx`:
    - Hiển thị danh sách card thư viện (tên, chủ đề, số câu hỏi, ngày cập nhật).
    - Modal tạo thư viện mới (tên, chủ đề, mô tả).
    - Modal sửa thông tin thư viện.
    - Modal xác nhận xóa thư viện.
    - Thanh tìm kiếm và sắp xếp theo ngày/thời gian.
    - Trạng thái rỗng (empty state) khi chưa có thư viện.
  - Cấu hình alias `@/` trong `vitest.config.ts`.
  - Bộ unit test cho schemas và service layer (`src/lib/validations/library.test.ts`, `src/services/library.service.test.ts`).
- Không gồm: Soạn câu hỏi chi tiết (Bước 6), import OCR (Bước 7 & 8).
- Nghiệm thu:
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` pass;
  - PR mở vào `dev` với nhãn `agent:agy`.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/library-crud
- Đã xong:
  - Cài đặt `zod@3.24.2`.
  - Tạo `src/lib/validations/library.ts` và unit test `library.test.ts` (7 tests).
  - Xây dựng `src/services/library.service.ts` và unit test `library.service.test.ts` (7 tests kiểm tra CRUD và phân quyền sở hữu).
  - Xây dựng API endpoints tại `src/app/api/libraries/route.ts` và `src/app/api/libraries/[id]/route.ts`.
  - Xây dựng Dashboard Neobrutalism tại `src/app/dashboard/page.tsx` và `src/components/dashboard/dashboard-client.tsx`.
  - Chạy full check suite: format (pass), lint (pass), typecheck (pass), test (27/27 pass across 5 files), build (pass), e2e (pass), compose config (pass).
- Đang dở: Mở PR vào `dev` và chờ review/merge.
- Test hiện tại:
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warning).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (27 passed across 5 test files).
  - `npm run build`: PASS (tất cả dynamic routes & pages biên dịch thành công).
  - `npm run test:e2e`: PASS (2/2 desktop & mobile).
  - `docker compose --env-file .env.example config --quiet`: PASS.
- Quyết định đã chốt:
  - Tách bạch service layer với API routes và UI components theo đúng nguyên tắc kiến trúc.
  - Kiểm tra quyền sở hữu tuyệt đối ở server: người dùng A không thể đọc/sửa/xóa thư viện của người dùng B.
- Việc còn lại: Mở PR vào `dev`, chờ review và merge để tiếp tục Bước 6 (`feature/question-manual`).
- Câu hỏi chưa giải quyết: Không có.

## Nhật ký bàn giao

- 2026-11-20 01:27 +07: agy khởi tạo branch `feature/library-crud` từ `dev` (sau khi PR #4 `feature/ui-theme` đã merge).
- 2026-11-20 01:31 +07: agy hoàn tất triển khai Library CRUD, Dashboard, validation, tests và build verification. Sẵn sàng mở PR.
