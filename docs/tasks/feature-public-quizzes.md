# feature/public-quizzes

## Spec

- **Mục tiêu**: Xây dựng toàn diện 2 cấp độ sử dụng cho đề thi công khai:
  1. **Cấp độ 1 - Chia sẻ link làm bài trực tiếp**: Cho phép chủ sở hữu bật/tắt chế độ công khai (`isPublic`) cho đề thi, lấy link làm bài (`/quiz/take/[id]`). Thí sinh có thể làm bài có tài khoản hoặc làm dưới dạng khách vãng lai (nhập họ tên/biệt danh) mà không cần đăng nhập.
  2. **Cấp độ 2 - Kho đề thi cộng đồng (Public Quiz Explorer & Clone)**: Trang khám phá (`/explore`) và Tab cộng đồng hiển thị tất cả đề thi công khai, hỗ trợ tìm kiếm, lọc chuyên đề, làm bài trực tiếp và "Lưu về thư viện" (Clone/Fork) để tùy biến thêm bớt câu hỏi.

- **Phạm vi file**:
  - Prisma Schema: `prisma/schema.prisma` (thêm `isPublic` vào `Library`, `userId` nullable và `guestName` vào `Attempt`), migration mới.
  - Zod Validations:
    - `src/lib/validations/library.ts` (thêm `isPublic` cho schema create/update).
    - `src/lib/validations/attempt.ts` (thêm `guestName` cho `submitAttemptSchema`).
  - Service Layer:
    - `src/services/library.service.ts`: `toggleLibraryPublic`, `getPublicLibraries`, `cloneLibrary`, cập nhật `getLibraryById`.
    - `src/services/quiz.service.ts`: cho phép guest lấy đề public và nộp bài với `guestName`.
    - `src/services/results.service.ts`: cho phép xem kết quả của guest attempt.
  - Middleware & Access Control:
    - `src/lib/auth/access-control.ts`: cho phép truy cập `/explore`, `/quiz/take/*`, `/quiz/results/*` cho khách chưa đăng nhập khi đề là public.
  - API Endpoints:
    - `GET /api/libraries/public`: tìm kiếm và lấy danh sách đề thi công khai.
    - `POST /api/libraries/[id]/public`: bật/tắt public cho đề thi (chủ sở hữu).
    - `POST /api/libraries/[id]/clone`: nhân bản đề thi công khai vào tài khoản người dùng hiện tại.
    - `GET & POST /api/libraries/[id]/quiz`: hỗ trợ cả user đăng nhập và guest khi đề public.
    - `GET /api/attempts/[id]`: cho phép xem kết quả lượt làm bài của guest.
  - UI Components (Neobrutalism):
    - `src/components/library/question-manager-client.tsx`: nút Bật/Tắt công khai, badge trạng thái, nút Sao chép link chia sẻ.
    - `src/components/quiz/quiz-take-client.tsx`: hỗ trợ nhập tên thí sinh đối với khách vãng lai, hiển thị banner thông báo.
    - `src/components/quiz/quiz-results-client.tsx`: hỗ trợ hiển thị kết quả cho khách, CTA đăng nhập để lưu kết quả.
    - `src/app/explore/page.tsx` & `src/components/explore/explore-client.tsx`: giao diện Kho đề thi cộng đồng (tìm kiếm, lọc, làm bài, clone).
    - `src/components/dashboard/dashboard-client.tsx`: thêm liên kết/tab đến Kho đề cộng đồng.
  - Unit tests:
    - Cập nhật và bổ sung test cho services và validations.

## Trạng thái

- **Agent hiện tại**: agy
- **Tiến độ**: Hoàn tất 100%
- **Các bổ sung & sửa lỗi**:
  - Tùy chọn Công khai / Riêng tư khi tạo thư viện mới (cả thủ công và từ tài liệu).
  - Tùy chọn chỉnh sửa Công khai / Riêng tư khi sửa thư viện trong Modal Edit và nút toggle nhanh trên từng thẻ đề thi Dashboard.
  - Sửa triệt để lỗi interactive transaction timeout khi tạo thư viện từ tài liệu nhiều câu hỏi bằng `tx.question.createMany` và kéo dài timeout lên 30s.
- **Kết quả kiểm thử**:
  - `npm run typecheck`: Passed (0 lỗi)
  - `npm run lint`: Passed (0 warning)
  - `npm run format:check`: Passed
  - Unit tests: 52/52 passed
  - Production build (`npm run build`): Thành công (tất cả 17 static & dynamic pages)
- **Nhánh**: `feature/public-quizzes`
