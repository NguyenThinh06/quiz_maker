# feat(question): implement question manual management, service layer, and question editor UI

## Mục đích và thay đổi

Xây dựng tính năng quản lý câu hỏi thủ công (thêm, sửa, xóa câu hỏi trắc nghiệm và đúng/sai, có đáp án và giải thích) theo đúng yêu cầu Bước 6/12 trong `docs/plan.md`.

Các thay đổi chính:

- Schema validation tại `src/lib/validations/question.ts`:
  - `createQuestionSchema`: kiểm tra nội dung, loại câu hỏi (`MULTIPLE_CHOICE`, `TRUE_FALSE`), tối thiểu 2 lựa chọn, và bắt buộc `correctAnswer` phải nằm trong các lựa chọn.
  - `updateQuestionSchema`: hỗ trợ cập nhật từng phần và kiểm tra tính toàn vẹn của đáp án.
- Service layer `src/services/question.service.ts`:
  - Đóng gói use-case câu hỏi: `getQuestionsByLibrary`, `getQuestionById`, `createQuestion`, `updateQuestion`, `deleteQuestion`.
  - Kiểm tra quyền sở hữu thư viện server-side (`ForbiddenError`, `NotFoundError`).
- API routes:
  - `src/app/api/libraries/[id]/questions/route.ts`: GET danh sách câu hỏi theo thư viện, POST tạo câu hỏi.
  - `src/app/api/questions/[id]/route.ts`: GET chi tiết câu hỏi, PATCH cập nhật, DELETE xóa.
- Giao diện quản lý câu hỏi Neobrutalism:
  - `src/app/library/[id]/page.tsx`: Server Component xác thực và tải trước thư viện cùng câu hỏi.
  - `src/components/library/question-manager-client.tsx`: Giao diện Neobrutalism trực quan với Card câu hỏi, nhãn loại câu hỏi, đánh dấu đáp án đúng, hiển thị giải thích; Modal soạn câu hỏi linh hoạt chuyển đổi giữa Trắc nghiệm và Đúng/Sai; Modal sửa và Modal xóa.
- Unit tests:
  - `src/lib/validations/question.test.ts`: 7 tests kiểm tra validation rules.
  - `src/services/question.service.test.ts`: 8 tests kiểm tra CRUD và phân quyền sở hữu.

## Kiểm thử

- [x] `npm run format:check`
- [x] `npm run lint` (0 warning)
- [x] `npm run typecheck`
- [x] `npm test` (42/42 tests passed trên 7 files)
- [x] `npm run build` (Next.js build success, định tuyến `/library/[id]`, `/api/libraries/[id]/questions`, `/api/questions/[id]`)
- [x] `npm run test:e2e` (2/2 passed desktop & mobile)
- [x] `docker compose --env-file .env.example config --quiet`

## Rủi ro, migration và cấu hình

- Không có DB migration mới (bảng `questions` đã được cấu hình từ Bước 2).
- Không để lộ lỗi nội bộ ra client; server log an toàn.

## Lệnh cài đặt và domain

Không thêm dependency mới (sử dụng Prisma, Zod, BoldKit đã cài sẵn).

## Review và merge

- Base: `dev`
- Head: `feature/question-manual`
- Nhãn: `agent:agy`
- Người điều hành hoặc Codex review trước khi squash merge vào `dev`.
