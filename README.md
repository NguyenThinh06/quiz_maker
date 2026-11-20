# ⚡ Quiz Maker

> **Nền tảng tạo đề thi, quản lý ngân hàng câu hỏi và làm bài trắc nghiệm trực tuyến.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-quizmaker--weld--seven.vercel.app-FFE600?style=for-the-badge&logo=vercel&logoColor=black)](https://quizmaker-weld-seven.vercel.app)
[![Release](https://img.shields.io/badge/Release-v1.1.0-FF5722?style=for-the-badge)](https://github.com/NguyenThinh06/quiz_maker/releases/tag/v1.1.0)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-2563EB?style=for-the-badge&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)

---

## 📸 Giao diện ứng dụng (Preview)

### 1. Bảng điều khiển & Quản lý khảo thí

![Bảng điều khiển Quiz Maker](docs/screenshots/bootstrap-desktop.png)

### 2. Kho đề thi cộng đồng & Làm bài trực tuyến

![Kho đề thi cộng đồng](docs/screenshots/explore-desktop.png)

---

## 🛠️ Công nghệ cốt lõi (Tech Stack)

| Thành phần          | Công nghệ sử dụng                                          | Mục đích                                                      |
| ------------------- | ---------------------------------------------------------- | ------------------------------------------------------------- |
| **Core Framework**  | **Next.js 16** (App Router, Turbopack) & **React 19**      | Nền tảng fullstack hiệu năng cao, SSR & Server Actions        |
| **Language**        | **TypeScript 6.0**                                         | Type safety nghiêm ngặt cho toàn bộ dự án                     |
| **Styling & UI**    | **Tailwind CSS v4** + **BoldKit**                          | Thiết kế neobrutalism đậm nét, độ tương phản cao, responsive  |
| **Database**        | **PostgreSQL** trên **Supabase** (Region Singapore `sin1`) | Cơ sở dữ liệu quan hệ, kết nối qua Transaction Pooler         |
| **ORM**             | **Prisma 6**                                               | Quản lý schema, query type-safe và migrations tự động         |
| **Authentication**  | **Auth.js (NextAuth v5)**                                  | Đăng nhập linh hoạt: Email/Password (bcryptjs) & Google OAuth |
| **Email Service**   | **Resend API**                                             | Gửi mã OTP xác minh tài khoản tự động                         |
| **File Processing** | **SheetJS (xlsx)**                                         | Nhập đề thi trực tiếp từ Excel (.xlsx, .xls), CSV và JSON     |
| **Hosting & CDN**   | **Vercel** (Region Singapore `sin1`)                       | Triển khai serverless function với độ trễ thấp (<30ms)        |

---

## 📄 License

Bản quyền © 2026 Quiz Maker. Mọi quyền được bảo lưu.
