# feature/import-upload

## Spec

- Mục tiêu: Triển khai tính năng tải lên tài liệu (PDF, hình ảnh PNG/JPEG/WEBP) vào kho lưu trữ S3/MinIO và tạo bản ghi nguồn dữ liệu (Source) phục vụ cho pipeline OCR.
- Phạm vi:
  - Cài đặt `@aws-sdk/client-s3` và module kết nối S3 tương thích MinIO tại `src/lib/storage/s3.ts`.
  - Định nghĩa Zod schemas tại `src/lib/validations/source.ts` (`createSourceSchema`, `sourceUploadSchema`) kiểm tra dung lượng tối đa 10MB và loại file MIME hợp lệ.
  - Xây dựng service layer tại `src/services/source.service.ts`:
    - `uploadAndCreateSource(userId, fileBuffer, fileName, mimeType)`
    - `getSourcesByUser(userId)`
    - `getSourceById(sourceId, userId)`
    - `deleteSource(sourceId, userId)`
    - Kiểm tra nghiêm ngặt quyền sở hữu người dùng và dọn dẹp file tương ứng trong kho lưu trữ S3 khi xóa.
  - Xây dựng API endpoints:
    - `src/app/api/sources/route.ts` (GET danh sách tài liệu của user, POST upload qua FormData).
    - `src/app/api/sources/[id]/route.ts` (GET chi tiết nguồn dữ liệu, DELETE xóa nguồn và file trên S3).
  - Giao diện Import tài liệu Neobrutalism:
    - `src/app/import/page.tsx` (Server Component).
    - `src/components/import/import-client.tsx` (Client Component):
      - Khung kéo thả tài liệu kéo-thả (Drag & Drop) hoặc chọn file từ máy.
      - Hiển thị thông tin file được chọn (kích thước, định dạng, tên file).
      - Nút tải lên tài liệu với thanh tiến trình và thông báo kết quả.
      - Bảng danh sách các tài liệu đã tải lên, kèm trạng thái OCR (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`), nút xem trước OCR và nút xóa tài liệu.
  - Thêm bảo vệ route `/import` và `/ocr` trong `src/lib/auth/access-control.ts`.
  - Cập nhật nút truy cập "Nhập tài liệu & OCR" tại Dashboard `src/components/dashboard/dashboard-client.tsx`.
  - Unit tests cho validations và service (`src/lib/validations/source.test.ts`, `src/services/source.service.test.ts`).
- Không gồm: Worker OCR Python (Bước 8).
- Nghiệm thu:
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` pass;
  - PR mở vào `dev` với nhãn `agent:agy`.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/import-upload
- Đã xong:
  - Cài đặt `@aws-sdk/client-s3` (3.1172.0).
  - Xây dựng S3 client adapter tại `src/lib/storage/s3.ts`.
  - Tạo `src/lib/validations/source.ts` và unit tests `source.test.ts` (5 tests).
  - Xây dựng `src/services/source.service.ts` và unit tests `source.service.test.ts` (6 tests).
  - Xây dựng API routes tại `src/app/api/sources/route.ts` và `src/app/api/sources/[id]/route.ts`.
  - Xây dựng trang Import tài liệu tại `src/app/import/page.tsx` và `src/components/import/import-client.tsx`.
  - Cập nhật access control cho `/import` và `/ocr`.
  - Cập nhật Dashboard client để giáo viên dễ dàng truy cập Import.
- Đang dở: Đã mở PR vào `dev` (https://github.com/NguyenThinh06/quiz_maker/pull/new/feature/import-upload) và chờ review/merge.
- Test hiện tại:
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warning).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (53 passed across 9 test files).
  - `npm run build`: PASS (định tuyến `/import`, `/api/sources`, `/api/sources/[id]`).
  - `npm run test:e2e`: PASS (2/2 desktop & mobile).
  - `docker compose --env-file .env.example config --quiet`: PASS.
- Quyết định đã chốt:
  - Tài liệu tải lên S3 lưu với cấu trúc key `sources/{userId}/{uuid}_{filename}` tránh xung đột tên.
  - Metadata lưu contentType, sizeBytes, originalName trong bảng `sources`.
- Việc còn lại: Chờ review và merge PR vào `dev` để tiếp tục Bước 8 (`feature/ocr-worker`).
- Câu hỏi chưa giải quyết: Không có.

## Nhật ký bàn giao

- 2026-11-20 02:00 +07: agy khởi tạo branch `feature/import-upload` từ `dev` (sau khi PR #6 `feature/question-manual` đã merge).
- 2026-11-20 02:04 +07: agy hoàn tất upload S3 adapter, source service, API routes, giao diện kéo thả tài liệu và test.
- 2026-11-20 02:05 +07: agy đẩy commit `0522cf4` lên nhánh `feature/import-upload` và tạo spec handoff hoàn tất. Sẵn sàng merge.
