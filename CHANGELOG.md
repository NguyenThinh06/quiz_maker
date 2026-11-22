# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.0] - 2026-11-21

### Added

- **Tùy chọn chia sẻ kho đề linh hoạt (Share by Code vs. Public to All)**:
  - Bổ sung tùy chọn phân quyền khi bật chia sẻ kho đề trong trang Quản lý câu hỏi (`/library/[id]`):
    - **Công khai cho toàn bộ**: Hiển thị kho đề công khai trên trang Khám phá (`/explore`), mọi người dùng đều có thể tìm thấy và lấy về học tập.
    - **Tạo mã để người khác lấy (Mã bí mật)**: Tự động cấp mã chia sẻ riêng biệt (`Library.shareCode`), kho đề KHÔNG xuất hiện trên trang Khám phá. Chỉ những ai được gửi mã mới có thể nhập mã và lấy kho đề về tài khoản.
    - **Chuyển về riêng tư**: Thu hồi mã chia sẻ và tắt toàn bộ quyền truy cập công khai.
  - Hộp thoại Cài đặt chia sẻ kho đề trực quan chuẩn phong cách Neobrutalism, hiển thị mã chia sẻ, nút sao chép 1-chạm và hướng dẫn rõ ràng.
  - Cập nhật cơ sở dữ liệu: bổ sung cột `share_code` và chỉ mục tìm kiếm duy nhất (`shareCode @unique`) cho bảng `libraries`.
  - Hỗ trợ hàm `importLibraryByCode` tự động nhận diện và cho phép sao chép kho đề khi người nhận cung cấp đúng mã chia sẻ bí mật dù thư viện đang ở chế độ riêng tư.

### Changed & Refactored

- **Tinh gọn luồng làm bài và tạo bài kiểm tra ở Thư viện**:
  - Loại bỏ nút "Làm bài thi" trên thẻ thư viện tại Dashboard và thanh thao tác trang Quản lý câu hỏi.
  - Thống nhất quy trình làm bài: Thay thế bằng nút "Tạo bài kiểm tra", mở trực tiếp hộp thoại cấu hình đề thi chuẩn hóa (số câu hỏi, thời gian, xáo trộn).
  - Loại bỏ biểu ngữ lớn "Bạn có mã chia sẻ từ kho đề khác?" trên trang Khám phá (`/explore`), giữ lại nút "Nhập mã kho đề" trên thanh tiêu đề gọn gàng, tinh tế.
  - Hiển thị nhãn trạng thái trực quan trên thẻ thư viện Dashboard: `CÔNG KHAI`, `MÃ: [shareCode]`, hoặc `RIÊNG TƯ` kèm nút sao chép mã chia sẻ tiện lợi.
  - Dọn dẹp mã nguồn thừa (loại bỏ modal quick quiz select không còn sử dụng).
  - Bổ sung toàn diện các bài kiểm thử đơn vị cho API chia sẻ và dịch vụ thư viện (`library-sharing.test.ts`, `route.test.ts`).

## [1.2.0] - 2026-11-21

### Added

- **Kho bài kiểm tra tổng hợp trên Dashboard (Centralized Exam Repository)**:
  - Bổ sung tab **Kho bài kiểm tra** ngay trên Dashboard tổng quan, tập hợp toàn bộ các bài kiểm tra được tạo từ tất cả các thư viện câu hỏi của người dùng.
  - Lối tắt **Làm bài kiểm tra** ở màn hình Tổng quan chuyển hướng trực tiếp đến Kho bài kiểm tra tập trung kèm hiển thị số lượng đề thi sẵn sàng.
  - Thẻ thông tin bài thi hiển thị trực quan nguồn thư viện, mã chia sẻ, số lượng câu hỏi, thời lượng làm bài và tổng số lượt nộp bài.
  - Hỗ trợ tìm kiếm, lọc nhanh theo tiêu đề bài thi, chuyên đề/tên thư viện và mã chia sẻ (`shareCode`).
  - Hỗ trợ luồng tạo bài kiểm tra mới trực tiếp từ Dashboard: cho phép chọn thư viện có sẵn câu hỏi và mở hộp thoại cấu hình đề thi tức thì.
  - Các thao tác nhanh: làm bài thi ngay, xem bảng xếp hạng kết quả, sao chép link chia sẻ và xóa bài kiểm tra.
- **Lấy kho đề bằng mã chia sẻ trong Kho đề công khai (Import Question Bank by Code)**:
  - Bổ sung tính năng **Nhập mã kho đề** tại trang Kho đề thi công khai (`/explore`) cho phép người dùng nhập mã từ người khác để sao chép toàn bộ bộ câu hỏi về tài khoản cá nhân.
  - Hỗ trợ linh hoạt đa định dạng mã đầu vào: Mã chia sẻ bài kiểm tra (`Exam.shareCode`), mã định danh thư viện (`Library.id`), hoặc đường link liên kết (`/exam/[code]`, `/library/[id]`, `/quiz/take/[id]`).
  - Tự động chuẩn hóa và giải mã đường link, hỗ trợ tiền tố `#` hoặc `@` và tìm kiếm không phân biệt chữ hoa/chữ thường.
  - Tùy chọn đặt tên bộ đề mới theo ý muốn hoặc giữ nguyên tên gốc kèm ghi chú nguồn gốc.
  - Bổ sung nút sao chép nhanh mã kho đề trên từng thẻ đề thi công khai để người dùng dễ dàng chia sẻ mã với nhau.
- **API Endpoint & Service**:
  - `GET /api/exams`: Truy vấn danh sách toàn bộ bài kiểm tra đã tạo của người dùng.
  - `POST /api/libraries/import-by-code`: Endpoint nhập và sao chép kho đề bằng mã chia sẻ, xác thực phân quyền an toàn ở server.
  - Bổ sung hàm dịch vụ `getExamsByUser` và `importLibraryByCode` với đầy đủ kiểm thử đơn vị (unit tests).

### Refactored & Polished

- Tái cấu trúc phân lớp giữa UI Client, Service và Persistence theo đúng quy chuẩn kiến trúc của dự án.
- Tối ưu hóa truy vấn dữ liệu song song trên Server Component Dashboard (`Promise.all`).
- Đảm bảo toàn bộ quy chuẩn Neobrutalism (BoldKit tokens), responsive trên thiết bị di động, tablet và desktop.
- 100% CI checks xanh: ESLint 0 cảnh báo, TypeScript strict mode, Vitest 28/28 tệp kiểm thử pass, Next.js build tối ưu thành công.

## [1.1.0] - 2026-11-21

### Added

- **Tạo & Quản lý bài kiểm tra riêng biệt (Exam Model)**:
  - Cho phép người tạo tùy chọn số câu hỏi lấy từ thư viện (không bắt buộc lấy hết).
  - Tùy chỉnh thời lượng bài thi (15, 30, 45, 60 phút, không giới hạn hoặc số phút tùy ý).
  - Tùy chọn xáo trộn ngẫu nhiên thứ tự câu hỏi và thứ tự đáp án (A, B, C, D).
  - Tùy chọn chuyển hướng: vào làm bài ngay lập tức cho người học hoặc tạo link chia sẻ cho giáo viên.
  - Quản lý danh sách các bài kiểm tra đã tạo ngay trong Thư viện: hỗ trợ làm lại, lấy link chia sẻ, xem bảng xếp hạng và xóa bài kiểm tra.
- **Link thi bảo mật & Khách tham gia không cần đăng nhập**:
  - Mã chia sẻ duy nhất (`/exam/[shareCode]`) cho phép thí sinh/học sinh tham gia làm bài ngay cả khi Thư viện gốc đang ở chế độ **Private**.
  - Người nhận link chỉ cần nhập Họ tên/Biệt danh và bắt đầu làm bài.
- **Bảng xếp hạng trực tuyến & Giáo viên xem bài làm học sinh (Leaderboard & Submission Review)**:
  - Trang xếp hạng công khai `/exam/[shareCode]/ranking` với bục vinh danh Top 3 (Vàng, Bạc, Đồng) và bảng thống kê chi tiết.
  - Sắp xếp thứ hạng công bằng theo Điểm số cao nhất, Thời gian hoàn thành nhanh nhất và Thời điểm nộp bài.
  - **Giáo viên xem bài làm học sinh**: Người tạo link có thể bấm nút **"Xem bài làm"** ở từng thí sinh trên bảng xếp hạng hoặc bục Top 3 để mở Modal xem nhanh từng câu đúng/sai, đáp án học sinh chọn và giải thích chi tiết.
- **Xem kết quả & Chi tiết bài làm cho thí sinh (Exam Results Review)**:
  - Người làm bài sau khi nộp có thể xem ngay điểm số thang 10, số câu đúng/sai, thời gian làm và tỷ lệ chính xác.
  - Xem chi tiết từng câu hỏi với màu sắc phân biệt trực quan: đáp án bạn chọn, đáp án đúng của hệ thống và giải thích đáp án.
  - Cho phép thí sinh xem lại kết quả bài làm của mình ngay cả khi Thư viện gốc đang ở chế độ **Private**.
- **Tối ưu hóa toàn diện giao diện Mobile, iPad & Desktop**:
  - Thanh trạng thái và đồng hồ đếm ngược cố định trên đỉnh màn hình (Sticky Header) với cảnh báo thời gian khẩn cấp.
  - Bảng điều hướng câu hỏi dạng Drawer/Bottom Sheet tiện lợi trên điện thoại, không che khuất đề thi và cho phép nhảy câu tức thì.
  - Kích thước nút bấm và ô lựa chọn đáp án thân thiện với cảm ứng ngón tay (`tap-target` tối ưu, font 16px chống tự động zoom trên iOS Safari).
  - Bố cục 2 cột mượt mà trên iPad và Desktop.

### Fixed

- **Giao diện hộp thoại Tạo bài kiểm tra (Create Exam Dialog)**:
  - Căn chỉnh lại kích thước hộp thoại linh hoạt (`w-[calc(100%-2rem)] sm:max-w-xl`), khắc phục tình trạng bó hẹp và tràn chữ ở phần tiêu đề và ô sao chép liên kết.
  - Tối ưu hàng liên kết chia sẻ dạng xếp chồng (`column`) trên điện thoại và hàng ngang (`row`) trên máy tính bảng/máy tính để bàn.
- **Tính tương thích cơ sở dữ liệu với CI (GitHub Actions)**:
  - Đồng bộ định nghĩa cột `updated_at` trong tệp migration với lược đồ Prisma datamodel (`@updatedAt`), loại bỏ default dư thừa gây lỗi kiểm tra `prisma migrate diff` trong CI.

## [1.0.0] - 2026-11-20

### Added

- **Xác thực đa phương thức & OTP Email**:
  - Hỗ trợ đăng ký và đăng nhập bằng Email và Mật khẩu (bảo mật với `bcryptjs`).
  - Hỗ trợ trường `username` cá nhân hóa trên toàn bộ ứng dụng.
  - Tích hợp dịch vụ Resend tự động gửi mã OTP 6 số xác minh kích hoạt email.
  - Khởi tạo tài khoản quản trị viên thông qua cấu hình biến môi trường (`.env`).
- **Tối ưu hóa hiệu năng & Vùng địa lý**:
  - Chuyển toàn bộ cơ sở dữ liệu và Vercel Serverless Functions sang cụm **Singapore (`sin1` / `ap-southeast-1`)** cho độ trễ <30ms từ Việt Nam.

### Fixed

- Remove duplicate Proxy/page session lookups while preserving server authorization,
  load library editing data together, and overlap public explore reads with auth.
- Refresh account status and role from the database on JWT validation; revoke
  deleted-user sessions and keep blocked-account sign-out working.
- Validate local sign-in callback paths; remove the client-only CAPTCHA gate.
- Return safe API errors and validate pagination, clone payloads and bulk deletes.
- Validate complete persisted questions after partial edits, preserve index zero,
  append after the maximum index and preserve custom imported option IDs.
- Reject invalid/duplicate quiz answers and invalid start dates; revoke anonymous
  guest-result access after a public quiz becomes private.
- Add the missing public-quiz/guest-attempt migration, compatible with existing
  columns created by db push; run real DB tests and e2e in CI.
- Resolve dependency audit findings through Zod 4 and scoped Prisma config overrides.

### Changed

- Import Excel/CSV/JSON directly into PostgreSQL without retaining file binaries.
- Separate browser-safe question validation from server-side decoding/persistence.
- Move document preview to `/import/[id]`; reject invalid questions instead of
  creating fabricated fallback questions or answers.

### Removed

- S3/MinIO adapter and dependency, OCR API/worker/models and related Docker services.
- PDF/image/Markdown/TXT import and obsolete template options.

## [0.1.0] - 2026-11-20

### Added

- **Chore: Bootstrap & CI**:
  - Fullstack Next.js App Router (16.4.6), React 19, TypeScript strict mode, Tailwind CSS v4.
  - Multi-stage GitHub Actions CI workflow (formatting, linting, typechecking, vitest, build, Playwright e2e).
  - Docker Compose setup with PostgreSQL 18.7 Alpine and MinIO S3-compatible storage.
  - Liveness & healthcheck API at `/api/health`.

- **Database & Persistence**:
  - Prisma v6 ORM with versioned migrations (`20261119180147_init_schema`).
  - Models: `users`, `accounts`, `sessions`, `verification_tokens`, `libraries`, `sources`, `questions`, `attempts`, `attempt_answers`.

- **Authentication & RBAC**:
  - Auth.js v5 (NextAuth) with Google OAuth provider and local dev credentials.
  - Role-based access control (`USER`, `ADMIN`) and account locking (`isBlocked`) enforcement via middleware and server-side checks.

- **Design System & Neobrutalism**:
  - High-contrast Neobrutalism design tokens with BoldKit components.
  - Responsive layouts, accessible WCAG AA contrast, custom motion CSS tokens.

- **Library Management**:
  - Full CRUD operations for question libraries with topic tagging, search, and sorting.
  - Strict server-side ownership enforcement.

- **Question Authoring**:
  - Interactive question editor supporting `MULTIPLE_CHOICE` and `TRUE_FALSE` questions.
  - Correct answer verification, custom explanation, and ordering index.

- **Document Import & S3 Storage**:
  - Drag-and-drop document upload (PDF, PNG, JPEG, WebP up to 10MB) into S3/MinIO bucket.
  - Unique UUID storage keys, automatic bucket creation, and cascade cleanup.

- **OCR Worker & Text Extraction**:
  - Standalone Python FastAPI worker with Tesseract OCR (supporting `vie`, `fra`, `eng`) and `pypdf`.
  - Multi-stage `docker/ocr.Dockerfile` and `compose.yaml` integration.
  - Interactive OCR text editor, character counter, live question preview, and automatic quiz generator.

- **Quiz Taking & Scoring Engine**:
  - Clean exam-taking UI with progress bar, question selector palette, and answer review dialog.
  - Server-side scoring engine (0-10 scale) without leaking correct answers to client during quiz.

- **Results & Performance Review**:
  - Detailed score card, accuracy percentage, time tracking, and filterable answer review table.
  - Explanations for correct and incorrect answers.

- **Admin Management**:
  - Dedicated admin panel (`/admin`) with user directory, role badges, library/attempt counts, and account lock/unlock toggles.
