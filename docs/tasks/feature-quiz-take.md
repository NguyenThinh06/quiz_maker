# feature/quiz-take

## Spec

- Mục tiêu: Xây dựng luồng làm bài thi trắc nghiệm (`/quiz/take/[id]`), tính điểm tự động và lưu lượt làm bài (`Attempt`, `AttemptAnswer`) vào cơ sở dữ liệu.
- Phạm vi:
  - Zod validation schema: `src/lib/validations/attempt.ts`.
  - Service layer: `src/services/quiz.service.ts`:
    - `getQuizForTaking(libraryId, userId)`: tải câu hỏi cho thí sinh, bảo mật ẩn `correctAnswer` và `explanation`.
    - `submitQuiz(libraryId, userId, answers, startedAt)`: chấm điểm trên thang 10, lưu `Attempt` và `AttemptAnswer` trong transaction.
  - API endpoint: `src/app/api/libraries/[id]/quiz/route.ts` (GET câu hỏi, POST nộp bài).
  - Giao diện Neobrutalism làm bài:
    - `src/app/quiz/take/[id]/page.tsx`
    - `src/components/quiz/quiz-take-client.tsx`:
      - Thanh tiến trình câu hỏi (Progress component).
      - Bảng chọn nhanh câu hỏi (Question palette 1, 2, 3...).
      - Lựa chọn đáp án với giao diện Neobrutalism.
      - Dialog xác nhận nộp bài hiển thị số câu đã làm và số câu chưa làm.
      - Chuyển hướng đến màn hình kết quả `/quiz/results/[attemptId]`.
  - Nút "Làm bài thi" tại trang chi tiết thư viện `question-manager-client.tsx`.
  - Unit tests: `src/services/quiz.service.test.ts`, `src/lib/validations/attempt.test.ts`.

## Trạng thái

- Agent hiện tại: agy
- Đã xong: Hoàn tất 100% code, service, UI và tests (66 tests passed).
