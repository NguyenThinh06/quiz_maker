# feat(math): integrate KaTeX math rendering, OCR glitch normalizer, and admin security hardening

## Mục đích và thay đổi

Tối ưu hóa và hỗ trợ hiển thị ký hiệu, công thức Toán học chuẩn LaTeX/KaTeX trực quan xuyên suốt các phân hệ của Quiz Maker (đặc biệt giải quyết lỗi hiển thị thô và lỗi OCR `\pl` -> `\pi` trong ảnh chụp màn hình kiểm tra đề thi), đồng thời thắt chặt bảo mật cho tài khoản Quản trị viên (Admin).

Các thay đổi chính:

1. **Cài đặt thư viện KaTeX**:
   - `katex@0.16.21` và `@types/katex@0.16.7`.
   - Nạp `katex/dist/katex.min.css` vào `src/app/layout.tsx`.
2. **Bộ chuẩn hóa Toán học (`src/lib/math/normalizer.ts`)**:
   - Tự động sửa lỗi OCR toán học tiếng Việt phổ biến: `\pl` $\to$ `\pi`, `\inft` $\to$ `\infty`.
   - Chuẩn hóa khoảng trắng chỉ số trên/dưới `_ {` $\to$ `_{`.
   - Tự động cân bằng và đóng dấu `$` khi bị thiếu ở cuối chuỗi.
3. **Component hiển thị an toàn `MathText` (`src/components/math/math-text.tsx`)**:
   - Tự động phân tách và biên dịch công thức nội dòng (`$...$`) và khối (`$$...$$`).
   - Khử nguy cơ XSS với cấu hình KaTeX `trust: false` và an toàn kiểu React text node.
   - Cơ chế fallback an toàn: không làm sập giao diện React ngay cả khi công thức nhập sai cú pháp.
4. **Tích hợp UI toàn diện**:
   - **Xem trước nguồn đề (`src/components/import/source-preview-client.tsx`)**: Sửa triệt để lỗi hiển thị trong ảnh chụp.
   - **Quản lý ngân hàng câu hỏi (`src/components/library/question-manager-client.tsx`)**: Hiển thị công thức ở câu hỏi, lựa chọn, giải thích và tích hợp **Live Preview** tức thời khi soạn thảo câu hỏi.
   - **Chi tiết đề thi (`src/components/exam/exam-questions-page-client.tsx`)**: Hiển thị công thức trong danh mục câu hỏi đề thi.
   - **Làm bài kiểm tra & thi thử (`src/components/quiz/quiz-take-client.tsx`, `src/components/exam/exam-take-client.tsx`)**: Hiển thị sắc nét cho học sinh/thí sinh làm bài.
   - **Xem kết quả & Lời giải (`src/components/quiz/quiz-results-client.tsx`, `src/components/exam/exam-ranking-client.tsx`)**: Hiển thị công thức trong kết quả thi và đối chiếu đáp án.
   - **Xử lý nhập liệu đề (`src/lib/import/questions.ts`)**: Tiền chuẩn hóa công thức ngay từ khâu import dữ liệu file/văn bản.
5. **Bảo mật tài khoản Quản trị viên (`src/lib/auth/admin-seed.ts`)**:
   - Loại bỏ hardcode mật khẩu, chuyển sang đọc từ biến môi trường `ADMIN_EMAIL` và `ADMIN_PASSWORD`.
   - Loại bỏ việc tự động ghi đè mật khẩu của tài khoản đã tồn tại.

## Kiểm thử

- [x] `npm run format:check` (Pass, toàn bộ file chuẩn Prettier)
- [x] `npm run lint` (Pass, 0 error, 0 warning)
- [x] `npm run typecheck` (Pass, zero type error)
- [x] `npm run test` (32 test files passed, 199 unit tests passed)
- [x] `npm run build` (Next.js production build succeeded with Turbopack)

## Lệnh cài đặt

```sh
npm install katex
npm install -D @types/katex
```
