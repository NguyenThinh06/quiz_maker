# chore(release): complete MVP v0.1.0 with OCR worker, quiz taking, results, admin panel, and documentation

## Mục đích và thay đổi

Hoàn thành toàn diện các bước còn lại từ Bước 8 đến Bước 12 theo đúng kế hoạch `docs/plan.md`:

1. **Bước 8 - Worker OCR & Bóc tách đề thi (`feature/ocr-worker`)**:
   - Python FastAPI worker với Tesseract OCR (hỗ trợ `vie`, `fra`, `eng`) và `pypdf`.
   - `docker/ocr.Dockerfile` và cấu hình dịch vụ `ocr-worker` trong `compose.yaml`.
   - Parser nhận diện câu hỏi trắc nghiệm thông minh từ văn bản thô.
   - Trình chỉnh sửa văn bản OCR trực quan, đếm ký tự, xem trước câu hỏi và tạo thư viện tự động tại `/ocr/preview/[id]`.

2. **Bước 9 - Làm bài thi trắc nghiệm (`feature/quiz-take`)**:
   - Giao diện làm bài thi tại `/quiz/take/[id]` với thanh tiến trình câu hỏi (Progress component), bảng chọn nhanh câu hỏi (Question palette 1, 2, 3...).
   - Hộp thoại xác nhận nộp bài hiển thị số câu đã trả lời và cảnh báo câu chưa làm.
   - Chấm điểm server-side thang điểm 10 an toàn, lưu `Attempt` và `AttemptAnswer`.

3. **Bước 10 - Bảng điểm & Kết quả (`feature/results`)**:
   - Màn hình kết quả bài làm tại `/quiz/results/[id]`.
   - Thẻ điểm số tổng quan: Điểm số / 10, Huy hiệu Đạt / Cần ôn tập, Tỉ lệ %, Số câu đúng / sai, Thời gian làm bài.
   - Bảng lọc chi tiết: "Tất cả", "Câu sai", "Câu đúng" kèm giải thích chi tiết cho từng câu.

4. **Bước 11 - Quản trị viên (`feature/admin`)**:
   - Trang quản trị tại `/admin` chỉ dành cho người dùng có vai trò `ADMIN`.
   - Thống kê tổng số tài khoản, người dùng hoạt động, tài khoản bị khóa.
   - Bảng người dùng hiển thị số lượng thư viện và lượt thi đã thực hiện.
   - Tính năng Khóa / Mở khóa tài khoản người dùng (`isBlocked`) với hộp thoại xác nhận.

5. **Bước 12 - Release MVP v0.1.0 (`chore/release-mvp`)**:
   - Cập nhật trang chủ `/` với điều hướng trực quan đến tất cả các phân hệ.
   - Trang đăng nhập `/login` hỗ trợ Google OAuth và chế độ đăng nhập tài khoản thử nghiệm nhanh (Local Dev Login).
   - Hoàn thiện `README.md` và `CHANGELOG.md` chuẩn Keep a Changelog.

6. **Các cải tiến & bổ sung theo yêu cầu người dùng**:
   - **Tải lên tệp JSON chuẩn**: Cho phép tải lên tệp JSON câu hỏi và đáp án, tự động chuyển trạng thái `COMPLETED` để tạo thư viện ngay tức thì.
   - **Mẫu tệp tin chuẩn (JSON, Excel/CSV, Markdown)**: Bổ sung khu vực hướng dẫn trực quan với 3 tab, xem trước cú pháp, nút sao chép nhanh và tải trực tiếp tệp mẫu `quiz_template.json`, `quiz_template.csv`, `quiz_template.md`.
   - **Làm lại giao diện Đúng / Sai**: Thiết kế lại hoàn toàn lựa chọn câu hỏi Đúng / Sai thành 2 thẻ chọn to, rõ ràng với icon và badge chuẩn Neobrutalism, loại bỏ lỗi tràn chữ "TRU" / "FAL" và input đè lên chữ.
   - **Nhập nhiều tài liệu vào một thư viện**: Hỗ trợ chọn nhiều tài liệu (checkbox) để gộp câu hỏi thành 1 thư viện mới trên Dashboard và trang Tải tài liệu, hoặc nhập thêm câu hỏi từ tài liệu đã có ngay trong trang thư viện.
   - **Đổi tên nút thân thiện**: Đổi nút "Tải tài liệu & OCR" thành "Tải tài liệu" trên toàn bộ trang chủ, Dashboard và Import.
   - **Tạo thư viện trực tiếp từ Dashboard**: Bổ sung bảng các tài liệu đã tải lên / OCR kèm nút "Tạo thư viện" ngay trên Dashboard.
   - **Đổi tên & Nâng cấp trang Cài đặt (`/settings`)**:
     - Đổi tên từ "Cài đặt tài khoản" thành "Cài đặt" thống nhất toàn hệ thống.
     - **Cài đặt chế độ nền Sáng / Tối**: Tích hợp Theme Switcher (Sáng / Tối / Tự động theo hệ thống) với hiệu ứng circular reveal và biến CSS Neobrutalism.
     - **Thông tin người dùng**: Cập nhật tên hiển thị, xem email liên kết, vai trò hệ thống và thống kê hoạt động.
     - **Panel Quản trị viên (Admin Panel)**: Dành riêng cho tài khoản có vai trò `ADMIN`, tích hợp tính năng **Phân quyền** (thay đổi vai trò giữa Giáo viên và Quản trị viên), **Kiểm soát người dùng** (Khóa/Mở khóa tài khoản) và bộ lọc tìm kiếm người dùng.
     - **Đăng xuất**: Đăng xuất an toàn qua NextAuth.

## Kiểm thử

- [x] `npm run format:check` (100% Prettier)
- [x] `npm run lint` (0 warning, 0 error)
- [x] `npm run typecheck` (TypeScript strict mode)
- [x] `npm test` (66/66 unit tests passed trên 14 files)
- [x] `python -m pytest worker/tests` (3/3 tests passed)
- [x] `npm run build` (Next.js App Router 12 static/dynamic routes compiled successfully)
- [x] `npm run test:e2e` (Playwright passed on desktop & mobile)
- [x] `docker compose --env-file .env.example config --quiet` (Valid config)

## Review và merge

- Base: `dev`
- Head: `feature/ocr-worker`
- Nhãn: `agent:agy`
- Người điều hành review và squash merge vào `dev`, sau đó hợp nhất vào `main` gắn tag `v0.1.0`.
