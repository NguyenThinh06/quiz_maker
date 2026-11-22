# feature/math-katex

## Spec

- **Mục tiêu**: Tối ưu hóa và hỗ trợ hiển thị các biểu thức, ký hiệu toán học chuẩn KaTeX (LaTeX) xuyên suốt toàn bộ ứng dụng (Xem trước import, Ngân hàng câu hỏi, Chi tiết đề thi, Làm bài trắc nghiệm và Kết quả thi), tự động chuẩn hóa các lỗi OCR toán học phổ biến (`\pl` -> `\pi`, `\inft` -> `\infty`), và bảo mật tài khoản admin seed.
- **Phạm vi**:
  - Cài đặt thư viện: `katex` và `@types/katex`. Tích hợp style `katex/dist/katex.min.css`.
  - Tiện ích chuẩn hóa toán học:
    - `src/lib/math/normalizer.ts`: `normalizeMath(text)` tự động sửa lỗi OCR toán học, chuẩn hóa delimiters (`$ ... $`, `$$ ... $$`), tự động đóng cặp delimiter bị thiếu.
    - `src/lib/math/normalizer.test.ts`: Unit test độ bao phủ cao cho bộ chuẩn hóa.
  - UI Component:
    - `src/components/math/math-text.tsx`: Component an toàn XSS, hỗ trợ inline/block math với KaTeX, fallback gracefully khi cú pháp lỗi mà không làm crash React tree.
    - `src/components/math/math-text.test.tsx`: Unit test cho component `MathText`.
  - Tích hợp UI hiển thị:
    - `src/components/import/source-preview-client.tsx`: Hiển thị công thức trong xem trước câu hỏi, đáp án, giải thích.
    - `src/components/library/question-manager-client.tsx`: Hiển thị công thức trong danh sách câu hỏi và thêm Live Preview khi tạo/sửa câu hỏi.
    - `src/components/exam/exam-questions-page-client.tsx`: Hiển thị công thức trong trang câu hỏi đề thi.
    - `src/components/quiz/quiz-take-client.tsx` & `src/components/exam/exam-take-client.tsx`: Hiển thị công thức khi làm bài thi.
    - `src/components/quiz/quiz-results-client.tsx` & `src/components/exam/exam-ranking-client.tsx`: Hiển thị công thức trong kết quả thi & giải thích đáp án.
  - Bảo mật tài khoản Admin seed:
    - `src/lib/auth/admin-seed.ts`: Đọc credentials từ biến môi trường `ADMIN_EMAIL` và `ADMIN_PASSWORD` thay vì hardcode giá trị cố định, và không ghi đè lại mật khẩu đã tồn tại.

## Trạng thái

- Agent hiện tại: Antigravity
- Đã xong: Hoàn tất 100% tích hợp KaTeX, MathText, Math Normalizer (sửa lỗi OCR `\pl` -> `\pi`), Live Math Preview, tích hợp UI xuyên suốt các màn hình và cấu hình bảo mật tài khoản Admin seed qua biến môi trường. Toàn bộ unit tests, typecheck, lint và production build đều vượt qua.
- Branch: `feature/math-katex`
