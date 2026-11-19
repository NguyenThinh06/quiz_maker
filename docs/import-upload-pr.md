# feat(import): implement document upload to S3 storage and source management

## Mục đích và thay đổi

Triển khai tính năng tải lên tài liệu (PDF, hình ảnh PNG/JPEG/WEBP) vào kho lưu trữ S3/MinIO và tạo bản ghi nguồn dữ liệu (`sources`) theo đúng yêu cầu Bước 7/12 trong `docs/plan.md`.

Các thay đổi chính:

- Cài đặt `@aws-sdk/client-s3` và module kết nối S3 tương thích MinIO tại `src/lib/storage/s3.ts`. Tự động khởi tạo bucket nếu chưa có, hỗ trợ upload, download, và xóa file.
- Schema validation tại `src/lib/validations/source.ts`:
  - `sourceUploadSchema`: kiểm tra dung lượng tối đa 10MB và loại file hợp lệ (`application/pdf`, `image/png`, `image/jpeg`, `image/webp`).
  - `createSourceSchema`: validate metadata trước khi ghi vào cơ sở dữ liệu.
- Service layer `src/services/source.service.ts`:
  - `uploadAndCreateSource(userId, fileBuffer, fileName, mimeType)`
  - `getSourcesByUser(userId)`
  - `getSourceById(sourceId, userId)`
  - `deleteSource(sourceId, userId)` (đồng bộ xóa cả file trên S3/MinIO và record trong cơ sở dữ liệu).
  - Kiểm tra nghiêm ngặt quyền sở hữu người dùng (`ForbiddenError`, `NotFoundError`).
- API routes:
  - `src/app/api/sources/route.ts`: GET danh sách tài liệu của người dùng, POST upload file qua `multipart/form-data`.
  - `src/app/api/sources/[id]/route.ts`: GET chi tiết, DELETE xóa tài liệu và file trên storage.
- Giao diện Import tài liệu Neobrutalism:
  - `src/app/import/page.tsx`: Server Component xác thực và tải trước danh sách tài liệu nguồn.
  - `src/components/import/import-client.tsx`: Khung kéo thả trực quan (Drag & Drop), hiển thị thông tin file, thanh tiến trình upload, danh sách tài liệu đã tải lên kèm trạng thái OCR và nút xóa.
- Cập nhật access control:
  - Thêm bảo vệ cho `/import` và `/ocr` trong `src/lib/auth/access-control.ts`.
  - Thêm nút tắt "Nhập tài liệu & OCR" tại giao diện Dashboard.
- Unit tests:
  - `src/lib/validations/source.test.ts`: 5 tests kiểm tra kích thước và định dạng MIME.
  - `src/services/source.service.test.ts`: 6 tests kiểm tra upload, lấy danh sách, kiểm tra quyền sở hữu và xóa tài liệu.

## Kiểm thử

- [x] `npm run format:check`
- [x] `npm run lint` (0 warning)
- [x] `npm run typecheck`
- [x] `npm test` (53/53 tests passed trên 9 files)
- [x] `npm run build` (Next.js build success, định tuyến `/import`, `/api/sources`, `/api/sources/[id]`)
- [x] `npm run test:e2e` (2/2 passed desktop & mobile)
- [x] `docker compose --env-file .env.example config --quiet`

## Rủi ro, migration và cấu hình

- Không có DB migration mới (bảng `sources` đã được tạo từ Bước 2).
- Sử dụng biến môi trường S3 (`S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`) đã được cấu hình trong `.env.example`.
- Lưu trữ file trên MinIO với key có tiền tố UUID theo người dùng tránh xung đột tên.

## Lệnh cài đặt và domain

- Lệnh cài đặt: `npm install @aws-sdk/client-s3`
- Registry domain: `registry.npmjs.org`

## Review và merge

- Base: `dev`
- Head: `feature/import-upload`
- Nhãn: `agent:agy`
- Người điều hành hoặc Codex review trước khi squash merge vào `dev`.
