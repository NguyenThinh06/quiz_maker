# feat(library): implement library management, service layer, and Neobrutalism dashboard

## Mục đích và thay đổi

Xây dựng tính năng quản lý thư viện bài kiểm tra (tạo, xem, sửa, xóa, tìm kiếm và sắp xếp) cùng giao diện Dashboard theo đúng yêu cầu Bước 5/12 trong `docs/plan.md`.

Các thay đổi chính:

- Thêm thư viện `zod@3.24.2` phục vụ validation đầu vào.
- Định nghĩa schemas tại `src/lib/validations/library.ts` (`createLibrarySchema`, `updateLibrarySchema`, `libraryQuerySchema`).
- Service layer `src/services/library.service.ts`:
  - Đóng gói toàn bộ use-case truy xuất cơ sở dữ liệu.
  - Bắt buộc kiểm tra quyền sở hữu (`ForbiddenError`) và kiểm tra tồn tại (`NotFoundError`).
- API routes:
  - `src/app/api/libraries/route.ts`: GET danh sách thư viện người dùng, POST tạo thư viện mới.
  - `src/app/api/libraries/[id]/route.ts`: GET chi tiết, PATCH cập nhật, DELETE xóa thư viện.
- Dashboard Neobrutalism:
  - `src/app/dashboard/page.tsx`: Server Component xác thực và tải trước thư viện.
  - `src/components/dashboard/dashboard-client.tsx`: Giao diện tương tác Neobrutalism sử dụng Card, Badge, Button, Input, Textarea, Dialog từ BoldKit.
- Unit tests:
  - `src/lib/validations/library.test.ts`: 7 tests kiểm tra validation rules.
  - `src/services/library.service.test.ts`: 7 tests kiểm tra CRUD và phân quyền sở hữu.
- Cấu hình alias `@/` trong `vitest.config.ts`.

## Kiểm thử

- [x] `npm run format:check`
- [x] `npm run lint` (0 warning)
- [x] `npm run typecheck`
- [x] `npm test` (27/27 tests passed trên 5 files)
- [x] `npm run build` (Next.js build success, định tuyến `/dashboard`, `/api/libraries`, `/api/libraries/[id]`)
- [x] `npm run test:e2e` (2/2 passed desktop & mobile)
- [x] `docker compose --env-file .env.example config --quiet`

## Rủi ro, migration và cấu hình

- Không có DB migration mới (bảng `libraries` đã được cấu hình từ Bước 2).
- Không để lộ lỗi nội bộ ra client; server log an toàn.
- Dependency mới: `zod@3.24.2` khóa phiên bản chính xác.

## Lệnh cài đặt và domain

```sh
npm install --save-exact zod@3.24.2
```

Domain sử dụng: `registry.npmjs.org`.

## Review và merge

- Base: `dev`
- Head: `feature/library-crud`
- Nhãn: `agent:agy`
- Người điều hành hoặc Codex review trước khi squash merge vào `dev`.
