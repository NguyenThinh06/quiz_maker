# feature/results

## Spec

- Mục tiêu: Xây dựng màn hình hiển thị kết quả bài làm chi tiết (`/quiz/results/[id]`) và theo dõi lịch sử làm bài thi.
- Phạm vi:
  - Service layer: `src/services/results.service.ts`:
    - `getAttemptDetails(attemptId, userId)`: tính thời gian làm bài, tỷ lệ phần trăm chính xác, chi tiết từng câu kèm đáp án đúng và giải thích.
    - `getUserAttemptHistory(userId)`: danh sách lịch sử thi của người dùng.
  - API endpoints:
    - `src/app/api/attempts/[id]/route.ts`: GET chi tiết bài thi.
    - `src/app/api/attempts/route.ts`: GET lịch sử làm bài.
  - Giao diện Neobrutalism kết quả:
    - `src/app/quiz/results/[id]/page.tsx`
    - `src/components/quiz/quiz-results-client.tsx`:
      - Thẻ điểm số tổng quan: Điểm số / 10, Huy hiệu Đạt / Cần ôn tập, Tỉ lệ phần trăm, Số câu đúng / sai, Thời gian làm bài.
      - Bộ lọc: "Tất cả", "Câu sai", "Câu đúng".
      - Danh sách chi tiết câu hỏi với đáp án của người dùng vs đáp án đúng (tô màu xanh/đỏ rõ ràng) và lời giải thích.
      - Nút "Làm lại bài này" và "Về thư viện".
  - Unit tests: `src/services/results.service.test.ts`.

## Trạng thái

- Agent hiện tại: agy
- Đã xong: Hoàn tất 100% code, service, UI và tests.
