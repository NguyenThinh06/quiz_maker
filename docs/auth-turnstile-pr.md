# feat(auth): integrate Cloudflare Turnstile and email OTP verification

## Mục đích và thay đổi

Nâng cấp bảo mật và trải nghiệm cho hệ thống đăng nhập & đăng ký trên Quiz Maker:

1. **Loại bỏ CAPTCHA thủ công cũ:** Xóa bỏ hoàn toàn mã bảo vệ tự vẽ 5 chữ cái xoay màu ngẫu nhiên.
2. **Tích hợp Cloudflare Turnstile:**
   - Bảo vệ form Đăng nhập bằng Email & Mật khẩu chống brute-force và credential stuffing.
   - Thêm component `TurnstileWidget` (`src/components/auth/turnstile-widget.tsx`) nhúng script chính thức của Cloudflare.
   - Xác thực server-side token qua Cloudflare Siteverify API (`src/lib/auth/turnstile.ts`).
   - Hỗ trợ Cloudflare Test Dummy Keys tự động pass trong môi trường dev/test khi chưa cấu hình key.
3. **Luồng Đăng ký 2 bước (In-place Multi-step):**
   - Bước 1: Điền thông tin Username, Email, Mật khẩu.
   - Bước 2: Tự động sinh và gửi mã OTP 6 số qua Resend, người dùng nhập OTP để kích hoạt tài khoản (`emailVerified`).
   - Tích hợp bộ đếm ngược 60 giây và chức năng gửi lại mã OTP.
   - Cập nhật Credentials Provider trong `auth.ts` chặn đăng nhập đối với tài khoản chưa kích hoạt email (`EmailNotVerified`).

## Kiểm thử

- [x] `npm run format:check` (All matched files use Prettier code style)
- [x] `npm run lint` (0 errors, 0 warnings)
- [x] `npm run typecheck` (0 errors)
- [x] `npm test` (31 files passed, 192 unit tests passed)
- [x] `npm run build` (Next.js 16 App Router optimized build success)
- [x] `npm run test:e2e` (4 passed across desktop & mobile)

## Ảnh chụp giao diện (Screenshots)

- Desktop Login (Cloudflare Turnstile): `docs/screenshots/login-desktop.png`
- Mobile Login (Cloudflare Turnstile): `docs/screenshots/login-mobile.png`
- Desktop Register OTP (Step 2): `docs/screenshots/register-otp-desktop.png`
- Mobile Register OTP (Step 2): `docs/screenshots/register-otp-mobile.png`

## Biến môi trường mới

Thêm vào file `.env` và `.env.example`:

- `NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY`: Public site key lấy từ Cloudflare Dashboard -> Turnstile.
- `CLOUDFLARE_TURNSTILE_SECRET_KEY`: Secret key lấy từ Cloudflare Dashboard -> Turnstile.
- `EMAIL_FROM`: Địa chỉ người gửi theo tên miền đã xác thực trên Resend (ví dụ: `Quiz Maker <noreply@yourdomain.com>`).
