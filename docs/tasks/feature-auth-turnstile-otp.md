# feature/auth-turnstile-otp

## Spec

- Mục tiêu:
  - Loại bỏ CAPTCHA tự chế cũ (xoay màu chữ ngẫu nhiên).
  - Tích hợp Cloudflare Turnstile CAPTCHA cho Form Đăng nhập Email & Mật khẩu để chống Brute-Force.
  - Cập nhật luồng Đăng ký tài khoản: Khi người dùng đăng ký, hệ thống gửi mã OTP 6 số qua Resend, chuyển form sang bước 2 để nhập OTP xác thực email trước khi kích hoạt tài khoản.
  - Thêm cấu hình biến môi trường `NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY` và `CLOUDFLARE_TURNSTILE_SECRET_KEY` vào `.env.example` và `.env`.
- Phạm vi:
  - `src/lib/auth/turnstile.ts` và unit test `src/lib/auth/turnstile.test.ts`.
  - `src/app/api/auth/register/route.ts`: Cập nhật logic tạo user với `emailVerified: null`, sinh OTP và gửi mail qua `sendOtpEmail`.
  - `src/app/api/auth/verify-otp/route.ts`: Kích hoạt `emailVerified: new Date()`.
  - `src/lib/auth/auth.ts`: Xác thực `emailVerified` cho credentials provider.
  - `src/app/login/page.tsx`: Server action xác thực Turnstile token trước khi signIn.
  - `src/components/auth/turnstile-widget.tsx`: Widget nhúng Cloudflare Turnstile script với callback an toàn.
  - `src/components/auth/login-form-client.tsx`: Xóa captcha cũ, thêm Turnstile vào tab Login, thêm Step 2 nhập OTP vào tab Register.
  - `.env.example`: Thêm biến môi trường Turnstile.
- Không gồm: Thay đổi luồng đăng nhập Google OAuth.
- Nghiệm thu:
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều pass;
  - e2e tests liên quan auth pass;
  - Screenshots desktop và mobile cho trang đăng nhập mới với Turnstile và bước OTP.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/auth-turnstile-otp
- Đã xong:
  - Xóa bỏ hoàn toàn CAPTCHA tự tạo 5 ký tự cũ khỏi Login và Register.
  - Thêm biến môi trường `NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY` và `CLOUDFLARE_TURNSTILE_SECRET_KEY` vào `.env.example` và `.env`.
  - Tạo module xác thực Cloudflare Turnstile server-side `src/lib/auth/turnstile.ts` và component client `src/components/auth/turnstile-widget.tsx`.
  - Viết 5 unit tests cho Turnstile `src/lib/auth/turnstile.test.ts` (100% pass).
  - Tích hợp kiểm tra token Turnstile tại Server Action `handleCredentialsSignIn` trong `src/app/login/page.tsx`.
  - Bật kiểm tra `emailVerified` trong Credentials Provider tại `src/lib/auth/auth.ts`.
  - Cập nhật luồng đăng ký sang 2 bước (In-place Multi-step): Bước 1 điền form -> gửi OTP qua Resend -> Bước 2 nhập mã OTP 6 số để kích hoạt tài khoản.
  - Tích hợp bộ đếm ngược 60 giây và API gửi lại mã OTP `/api/auth/resend-otp`.
  - Viết test E2E `tests/e2e/auth-ui.spec.ts` và chụp ảnh màn hình giao diện Desktop/Mobile.
  - Toàn bộ suite kiểm tra vượt qua xuất sắc:
    - `npm run format:check`: PASS (All matched files use Prettier code style).
    - `npm run lint`: PASS (0 warnings, 0 errors).
    - `npm run typecheck`: PASS (0 errors).
    - `npm test`: PASS (31 test files, 192 passed).
    - `npm run build`: PASS (Optimized production build).
    - `npm run test:e2e`: PASS (4 passed across desktop & mobile).
- Đang dở: Sẵn sàng commit và mở PR vào `dev`.
- Quyết định đã chốt:
  - Áp dụng Turnstile cho Form Email & Mật khẩu để chống Brute-force.
  - Fallback sang Cloudflare Test Dummy Keys trong môi trường Dev/Test để không gián đoạn quá trình phát triển khi chưa điền key thật.
  - Triển khai Step 2 nhập OTP trực tiếp trên card hiện tại (In-place) tạo trải nghiệm liền mạch theo phong cách Neobrutalism.
- Việc còn lại: Chờ operator/reviewer xem xét PR.
- Câu hỏi chưa giải quyết: Không có.
