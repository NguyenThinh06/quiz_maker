# feat(quiz): add public quizzes sharing, guest test-taking, and community explorer

## Mục đích và thay đổi

Triển khai đầy đủ cả 2 cấp độ chia sẻ đề thi theo yêu cầu của Operator:

1. **Cấp độ 1 - Chia sẻ qua Link & Làm bài trực tiếp:**
   - Giáo viên/Chủ sở hữu có thể bật/tắt chế độ Công khai (`isPublic`) cho đề thi.
   - Thêm nút "Sao chép link làm bài" (`/quiz/take/[id]`) kèm thông báo trực quan.
   - Cho phép khách vãng lai (không cần đăng nhập tài khoản) truy cập link, nhập họ tên/biệt danh và làm bài thi trực tiếp với đầy đủ tính năng (trộn câu hỏi, trộn đáp án, đếm ngược thời gian, thanh tiến trình, palette câu hỏi).
   - Cho phép khách xem điểm số và giải thích chi tiết sau khi nộp bài; hiển thị lời nhắc đăng nhập để lưu kết quả.
2. **Cấp độ 2 - Kho đề thi cộng đồng (Public Quiz Marketplace & Clone):**
   - Tạo trang `/explore` (Kho đề thi công khai 🌐) cho phép mọi người tìm kiếm, duyệt theo chủ đề, xem tác giả và số lượt làm bài.
   - Nút "Làm bài thi" trực tiếp ngay trên từng thẻ đề thi.
   - Nút "Lưu về thư viện" (Clone/Fork): người dùng đã đăng nhập có thể nhân bản toàn bộ câu hỏi và đáp án từ đề thi công khai về thư viện cá nhân để tùy chỉnh.
   - Tích hợp lối tắt "Kho đề cộng đồng" tại Header và Dashboard.

## Các thay đổi chính

- **Prisma Schema (`prisma/schema.prisma`):**
  - Bảng `Library`: thêm cột `is_public` (`Boolean @default(false)`), đánh index `@@index([isPublic])`.
  - Bảng `Attempt`: sửa `user_id` thành nullable (`String?`) và thêm `guest_name` (`String?`) để hỗ trợ lượt thi của khách.
  - Đồng bộ cơ sở dữ liệu Supabase thông qua `prisma db push` và cập nhật Prisma Client.
- **Validations & Access Control:**
  - `src/lib/validations/library.ts`: cập nhật `createLibrarySchema` và `updateLibrarySchema` hỗ trợ `isPublic`.
  - `src/lib/validations/attempt.ts`: cập nhật `submitAttemptSchema` hỗ trợ `guestName`.
  - `src/lib/auth/access-control.ts`: cho phép khách truy cập `/explore`, `/quiz/take/*`, `/quiz/results/*`.
- **Services:**
  - `src/services/library.service.ts`: thêm `toggleLibraryPublic`, `getPublicLibraries`, `cloneLibrary`, cập nhật `getLibraryById`.
  - `src/services/quiz.service.ts`: hỗ trợ nộp bài với `guestName` và lấy câu hỏi khi đề là public mà không bắt buộc `userId`.
  - `src/services/results.service.ts`: cho phép xem kết quả của lượt làm bài khách.
- **API Endpoints:**
  - `GET /api/libraries/public`: tìm kiếm và phân trang đề thi công khai.
  - `POST /api/libraries/[id]/public`: bật/tắt chế độ công khai cho chủ đề thi.
  - `POST /api/libraries/[id]/clone`: sao chép đề thi công khai về tài khoản cá nhân.
  - `GET & POST /api/libraries/[id]/quiz`: hỗ trợ cả khách vãng lai và user có tài khoản.
  - `GET /api/attempts/[id]`: cho phép khách xem bảng kết quả thi của mình.
- **UI & Neobrutalism Components:**
  - `src/components/library/question-manager-client.tsx`: thêm huy hiệu trạng thái, nút Bật công khai / Chuyển riêng tư, nút Sao chép link chia sẻ.
  - `src/components/quiz/quiz-take-client.tsx`: bổ sung ô nhập tên thí sinh khi chưa đăng nhập.
  - `src/components/quiz/quiz-results-client.tsx`: bổ sung huy hiệu thí sinh và banner gợi ý đăng nhập.
  - `src/app/explore/page.tsx` & `src/components/explore/explore-client.tsx`: toàn bộ giao diện Kho đề thi cộng đồng.
  - `src/components/dashboard/dashboard-client.tsx`: thêm huy hiệu Công khai/Riêng tư trên thẻ đề, nút sao chép link nhanh và lối tắt vào Kho đề thi cộng đồng.
- **Unit Tests:**
  - Bổ sung unit tests cho `library.service.test.ts`, `quiz.service.test.ts`, `results.service.test.ts`, `access-control.test.ts`.

## Kiểm thử

- [x] `npm run typecheck` (Passed, 0 lỗi TypeScript)
- [x] `npm run lint` (Passed, 0 warning)
- [x] `npm run format:check` (Passed, tất cả files đúng chuẩn Prettier)
- [x] `npm run test` (46/46 unit tests passed)
- [x] `npm run build` (Next.js production build thành công 17/17 routes)

## Review và merge

- Base: `dev`
- Head: `feature/public-quizzes`
- Nhãn: `agent:agy`
- Người điều hành hoặc Codex review trước khi squash merge vào `dev`.
