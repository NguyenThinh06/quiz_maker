# ⚡ Quiz Maker

> **Hệ thống tạo, quản lý đề thi và làm bài trắc nghiệm trực tuyến dành cho giáo viên và học sinh.**  
> Thiết kế theo phong cách **Neobrutalism (BoldKit)** hiện đại, trực quan, tốc độ phản hồi cực nhanh trên nền tảng **Next.js 16 App Router** và **Supabase (Singapore Region)**.

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![Resend](https://img.shields.io/badge/Resend-Email_OTP-black?style=for-the-badge)](https://resend.com/)
[![Vercel](<https://img.shields.io/badge/Deploy-Vercel_(sin1)-black?style=for-the-badge&logo=vercel>)](https://vercel.com/)

🌐 **Live Demo:** [https://quizmaker-weld-seven.vercel.app](https://quizmaker-weld-seven.vercel.app)

---

## 🌟 Tính năng nổi bật

### 1. 🔐 Xác thực tài khoản linh hoạt & Bảo mật

- **Đăng ký bằng Email & Username**: Tên người dùng hiển thị cá nhân hóa (`username`), bảo mật email cá nhân.
- **Xác thực OTP Email qua Resend**: Tự động gửi mã OTP 6 số xác minh email kích hoạt tài khoản, chống spam và email ảo.
- **Đăng nhập đa phương thức**: Đăng nhập bằng Email + Mật khẩu (đã băm an toàn với `bcryptjs`) hoặc đăng nhập nhanh 1-click qua **Google OAuth**.
- **Phân quyền người dùng (RBAC)**: Hỗ trợ 2 vai trò `USER` (giáo viên/học sinh) và `ADMIN` (quản trị viên).

### 2. 📚 Quản lý ngân hàng câu hỏi & Thư viện đề

- **Tạo & Soạn thảo đề thi**: Hỗ trợ câu hỏi nhiều lựa chọn (Multiple Choice A/B/C/D) và Đúng/Sai (True/False) kèm giải thích chi tiết.
- **Nhập dữ liệu siêu tốc (Import)**: Tải lên trực tiếp từ file **Excel (.xlsx, .xls)**, **CSV** hoặc **JSON**. Tự động chuẩn hóa câu hỏi, kiểm tra tính hợp lệ và lưu trữ thẳng vào PostgreSQL.
- **Xem trước & Chỉnh sửa trực tiếp**: Xem trước nội dung đã nhập, chỉnh sửa nội dung câu hỏi trước khi tạo bộ đề chính thức.

### 3. 🎯 Thi thử trực tuyến & Chấm điểm tức thì

- **Giao diện làm bài thi chuyên nghiệp**: Có đồng hồ đếm ngược, chuyển đổi câu hỏi nhanh, giao diện tối ưu trên cả điện thoại và máy tính.
- **Chấm điểm tự động & Phân tích kết quả**: Xem điểm số, số câu đúng/sai và xem lại lời giải chi tiết của từng câu hỏi.
- **Lịch sử làm bài**: Lưu trữ lịch sử tất cả các lượt làm bài của từng tài khoản.

### 4. 🌍 Kho đề thi cộng đồng (Explore)

- Khám phá các bộ câu hỏi công khai từ cộng đồng giáo viên.
- **Sao chép (Clone) đề thi**: Cho phép sao chép bất kỳ bộ đề công khai nào về thư viện cá nhân để chỉnh sửa và sử dụng riêng.

### 5. 🛡️ Trang Quản trị (Admin Dashboard)

- Xem danh sách toàn bộ người dùng trong hệ thống.
- Thay đổi vai trò (USER <-> ADMIN).
- Khóa / Mở khóa tài khoản người dùng vi phạm.

---

## 🔑 Tài khoản Quản trị viên (Default Admin)

Hệ thống đã cấu hình sẵn tài khoản Admin mặc định:

- **Email:** `thinh@admin.com`
- **Mật khẩu:** `01102006`
- **Vai trò:** `ADMIN`

---

## 🚀 Công nghệ sử dụng (Tech Stack)

| Hạng mục               | Công nghệ                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Framework**          | [Next.js 16](https://nextjs.org/) (App Router, Turbopack, React 19)                                                   |
| **Giao diện (UI)**     | [Tailwind CSS v4](https://tailwindcss.com/) + BoldKit (Neobrutalism components) + [Lucide Icons](https://lucide.dev/) |
| **Xác thực (Auth)**    | [Auth.js (NextAuth v5)](https://authjs.dev/) + Google Provider + Credentials Provider                                 |
| **Email OTP**          | [Resend](https://resend.com) API                                                                                      |
| **Cơ sở dữ liệu**      | [PostgreSQL](https://www.postgresql.org/) trên [Supabase](https://supabase.com) (Region Singapore `ap-southeast-1`)   |
| **ORM**                | [Prisma 6](https://www.prisma.io/) (kèm Transaction Pooler qua Supavisor)                                             |
| **Xử lý file**         | [SheetJS (xlsx)](https://docs.sheetjs.com/) đọc file bảng tính Excel/CSV                                              |
| **Kiểm thử (Testing)** | [Vitest](https://vitest.dev/) (Unit tests) + [Playwright](https://playwright.dev/) (End-to-End tests)                 |
| **Deployment**         | [Vercel](https://vercel.com/) (Serverless Function Region `sin1` - Singapore)                                         |

---

## 🛠️ Hướng dẫn cài đặt & Chạy Local

### Yêu cầu hệ thống:

- **Node.js** >= 24 LTS
- **npm** >= 10
- _(Tùy chọn)_ Docker nếu muốn chạy PostgreSQL local

### 1. Clone repository & Cài đặt dependencies:

```bash
git clone https://github.com/NguyenThinh06/quiz_maker.git
cd quiz_maker
npm ci
```

### 2. Cấu hình biến môi trường:

Sao chép file `.env.example` thành `.env`:

```bash
cp .env.example .env
```

Cấu hình các biến trong file `.env`:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
AUTH_URL=http://localhost:3000
AUTH_SECRET=your-min-32-chars-auth-secret
DATABASE_URL="postgresql://user:password@host:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://user:password@host:5432/postgres"
RESEND_API_KEY="re_your_resend_api_key"
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"
```

### 3. Đồng bộ Database & Khởi chạy:

```bash
# Đẩy migration sang database
npm run db:deploy

# Khởi động máy chủ phát triển
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000) để trải nghiệm.

---

## 🧪 Kiểm tra chất lượng (Quality Checks)

Dự án áp dụng quy trình kiểm tra tự động nghiêm ngặt qua GitHub Actions CI:

```bash
npm run format:check   # Kiểm tra định dạng Prettier
npm run lint           # Kiểm tra lỗi cú pháp ESLint
npm run typecheck      # Kiểm tra TypeScript type safety
npm test               # Chạy toàn bộ Unit Tests (Vitest)
npm run build          # Tạo bản build production tối ưu
```

---

## 📄 Bản quyền (License)

Dự án được phát triển cho mục đích giáo dục và khảo thí. Mọi quyền được bảo lưu.
