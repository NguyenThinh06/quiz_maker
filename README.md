# Quiz Maker (MVP v0.1.0)

Web tạo và quản lý bài kiểm tra trắc nghiệm cho giáo viên, thiết kế theo phong cách Neobrutalism (BoldKit).

Hệ thống hỗ trợ toàn bộ quy trình:

1. **Đăng nhập & Quản lý vai trò**: Auth.js v5 (NextAuth) với Google OAuth và chế độ đăng nhập tài khoản thử nghiệm nhanh (Local Dev). Hỗ trợ hai vai trò: Giáo viên (`USER`) và Quản trị viên (`ADMIN`).
2. **Quản lý Thư viện (`/dashboard`)**: Tạo, sửa, xóa, gắn nhãn chủ đề và tìm kiếm bộ câu hỏi.
3. **Soạn câu hỏi thủ công (`/library/[id]`)**: Tạo câu hỏi nhiều lựa chọn (Multiple Choice) hoặc Đúng/Sai (True/False), chọn đáp án đúng, nhập lời giải thích chi tiết.
4. **Nhập tài liệu & S3 Storage (`/import`)**: Kéo thả tải tệp PDF hoặc ảnh (PNG, JPEG, WebP lên tới 10MB) vào MinIO/S3 với cơ chế bảo mật và phân quyền nghiêm ngặt.
5. **Worker OCR & Bóc tách đề thi (`/ocr/preview/[id]`)**: Worker Python FastAPI kết hợp Tesseract OCR (hỗ trợ tiếng Việt và tiếng Pháp), trình chỉnh sửa văn bản trực quan và bộ phân tích bóc tách câu hỏi tự động.
6. **Làm bài thi trắc nghiệm (`/quiz/take/[id]`)**: Giao diện làm bài trực quan, thanh tiến trình, bảng chọn câu hỏi nhanh và hộp thoại xác nhận nộp bài.
7. **Bảng điểm & Kết quả (`/quiz/results/[id]`)**: Chấm điểm tự động thang điểm 10, hiển thị tỉ lệ phần trăm, thời gian làm bài, bảng lọc câu đúng/sai kèm giải thích chi tiết.
8. **Khu vực Quản trị viên (`/admin`)**: Quản lý danh sách người dùng, xem số lượng thư viện/lượt thi, khóa và mở khóa tài khoản người dùng (`isBlocked`).

---

## 1. Yêu cầu hệ thống

- **Node.js**: Phiên bản 24 LTS (xem file `.nvmrc`).
- **npm**: Đi kèm với Node.js.
- **Docker & Docker Compose v2**: Để khởi chạy PostgreSQL, MinIO và OCR Worker.
- **Python**: Phiên bản 3.11+ (nếu muốn chạy riêng worker OCR ngoài Docker).

---

## 2. Hướng dẫn chạy môi trường Local

### Bước 1: Thiết lập biến môi trường

Sao chép tệp mẫu `.env.example` thành `.env`:

```powershell
Copy-Item .env.example .env
```

_(Trên macOS/Linux: `cp .env.example .env`)_

### Bước 2: Cài đặt các gói phụ thuộc

```bash
npm ci
```

### Bước 3: Khởi chạy các dịch vụ nền (PostgreSQL & MinIO)

```bash
docker compose up -d
```

Kiểm tra trạng thái container:

```bash
docker compose ps
```

### Bước 4: Khởi chạy ứng dụng Web

```bash
npm run dev
```

Mở trình duyệt truy cập: **`http://localhost:3000`**

> **Mẹo thử nghiệm nhanh (Local Dev Login):**  
> Khi chạy ở local, bạn có thể truy cập `http://localhost:3000/login` và bấm nút **"Giáo viên Demo"** (hoặc **"Admin Demo"**) để đăng nhập và trải nghiệm ngay toàn bộ tính năng mà không cần cấu hình Google Cloud Console!

---

## 3. Worker OCR (FastAPI + Tesseract)

Worker OCR được đóng gói sẵn trong `docker/ocr.Dockerfile` và có thể chạy qua Docker hoặc trực tiếp bằng Python.

### Chạy bằng Docker Compose:

```bash
docker compose --profile worker up -d ocr-worker
```

### Hoặc chạy trực tiếp bằng Python trên máy:

```bash
pip install -r worker/requirements.txt
uvicorn worker.main:app --host 0.0.0.0 --port 8000 --reload
```

Endpoint kiểm tra sức khỏe worker: `GET http://localhost:8000/health`

---

## 4. Bộ lệnh kiểm thử chất lượng mã nguồn

Tất cả các tiêu chuẩn kiểm thử bắt buộc đều có thể chạy độc lập:

```bash
# 1. Kiểm tra định dạng code (Prettier)
npm run format:check

# 2. Kiểm tra quy chuẩn linter (ESLint)
npm run lint

# 3. Kiểm tra kiểu dữ liệu TypeScript (Strict mode)
npm run typecheck

# 4. Chạy toàn bộ Unit Tests (Vitest)
npm test

# 5. Kiểm tra build sản phẩm Next.js
npm run build

# 6. Chạy End-to-End tests (Playwright)
$env:NEXT_PUBLIC_APP_URL="http://localhost:3000"
npm run test:e2e
```

---

## 5. Cấu trúc thư mục dự án

```
quizmaker/
├── docker/                 # Dockerfiles cho MinIO và OCR Worker
├── docs/                   # Kế hoạch chi tiết, đặc tả task và tài liệu PR
├── prisma/                 # Prisma schema và versioned migrations
├── src/
│   ├── app/                # Next.js App Router (pages, layouts, API routes)
│   ├── components/         # Neobrutalism UI components (BoldKit)
│   ├── lib/                # Database, S3 client, Auth, validations
│   ├── services/           # Service layer phân tách nghiệp vụ độc lập
│   └── styles/             # Global CSS variables và motion styles
├── tests/                  # End-to-End tests (Playwright)
└── worker/                 # Standalone Python FastAPI OCR Worker
```
