# feature/question-manual

## Spec

- Mục tiêu: Xây dựng tính năng quản lý câu hỏi thủ công trong thư viện (thêm, sửa, xóa câu hỏi trắc nghiệm và đúng/sai, có đáp án và giải thích) với xác thực quyền sở hữu và giao diện Neobrutalism.
- Phạm vi:
  - Định nghĩa Zod schemas tại `src/lib/validations/question.ts` (`createQuestionSchema`, `updateQuestionSchema`, `questionOptionSchema`) kiểm tra đáp án đúng phải trùng khớp với một trong các lựa chọn.
  - Xây dựng service layer tại `src/services/question.service.ts`:
    - `getQuestionsByLibrary(libraryId, userId)`
    - `getQuestionById(questionId, userId)`
    - `createQuestion(libraryId, userId, data)`
    - `updateQuestion(questionId, userId, data)`
    - `deleteQuestion(questionId, userId)`
    - Kiểm tra nghiêm ngặt quyền sở hữu thư viện chứa câu hỏi (`ForbiddenError`, `NotFoundError`).
  - Xây dựng API endpoints:
    - `src/app/api/libraries/[id]/questions/route.ts` (GET danh sách câu hỏi, POST tạo câu hỏi).
    - `src/app/api/questions/[id]/route.ts` (GET chi tiết, PATCH sửa, DELETE xóa câu hỏi).
  - Giao diện chi tiết thư viện và quản lý câu hỏi:
    - `src/app/library/[id]/page.tsx` (Server Component).
    - `src/components/library/question-manager-client.tsx` (Client Component):
      - Danh sách câu hỏi kèm đáp án đúng, nhãn trắc nghiệm / đúng-sai, giải thích.
      - Modal thêm câu hỏi (Dialog) hỗ trợ chuyển đổi linh hoạt: Nhiều lựa chọn (Multiple Choice) hoặc Đúng/Sai (True/False), thêm/bớt lựa chọn, radio chọn đáp án đúng, nhập giải thích.
      - Modal sửa câu hỏi và Modal xác nhận xóa câu hỏi.
  - Unit tests cho validations và question service (`src/lib/validations/question.test.ts`, `src/services/question.service.test.ts`).
- Không gồm: Import OCR (Bước 7 & 8), làm bài trắc nghiệm (Bước 9).
- Nghiệm thu:
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` pass;
  - PR mở vào `dev` với nhãn `agent:agy`.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/question-manual
- Đã xong:
  - Tạo `src/lib/validations/question.ts` và unit test `question.test.ts` (7 tests).
  - Xây dựng `src/services/question.service.ts` và unit test `question.service.test.ts` (8 tests kiểm tra toàn bộ CRUD và phân quyền sở hữu).
  - Xây dựng API routes tại `src/app/api/libraries/[id]/questions/route.ts` và `src/app/api/questions/[id]/route.ts`.
  - Xây dựng trang chi tiết thư viện và quản lý câu hỏi tại `src/app/library/[id]/page.tsx` và `src/components/library/question-manager-client.tsx`.
  - Chạy full check suite: format (pass), lint (pass), typecheck (pass), test (42/42 pass across 7 files), build (pass), e2e (pass), compose config (pass).
- Đang dở: Mở PR vào `dev` và chờ review/merge.
- Test hiện tại:
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warning).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (42 passed across 7 test files).
  - `npm run build`: PASS (định tuyến `/library/[id]`, `/api/libraries/[id]/questions`, `/api/questions/[id]`).
  - `npm run test:e2e`: PASS (2/2 desktop & mobile).
  - `docker compose --env-file .env.example config --quiet`: PASS.
- Quyết định đã chốt:
  - Dữ liệu `options` lưu dạng JSON array `[{ id: "A", text: "..." }]` cho trắc nghiệm và `[{ id: "true", text: "Đúng" }, { id: "false", text: "Sai" }]` cho đúng/sai.
  - Validation kiểm tra chặt chẽ `correctAnswer` phải nằm trong các lựa chọn.
- Việc còn lại: Mở PR vào `dev`, chờ review và merge để tiếp tục Bước 7 (`feature/import-upload`).
- Câu hỏi chưa giải quyết: Không có.

## Nhật ký bàn giao

- 2026-11-20 01:38 +07: agy khởi tạo branch `feature/question-manual` từ `dev` (sau khi PR #5 `feature/library-crud` đã merge).
- 2026-11-20 01:42 +07: agy hoàn tất triển khai Question CRUD, validation, service, UI và tests. Sẵn sàng mở PR.
