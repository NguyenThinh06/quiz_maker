# feature/ui-theme

## Spec

- Mục tiêu: Thiết lập hệ thống UI Neobrutalism sử dụng BoldKit trên nền shadcn/ui, định nghĩa đầy đủ token CSS variables trong `globals.css`, và cập nhật layout trang chủ.
- Phạm vi:
  - Khởi tạo `components.json` cho shadcn/ui.
  - Chạy dry-run kiểm tra và cài đặt toàn bộ component BoldKit theo `plan.md`: `button`, `card`, `input`, `textarea`, `label`, `badge`, `dialog`, `tabs`, `table`, `select`, `checkbox`, `radio-group`, `progress`, `dropdown-menu`, `sidebar`, `sonner`, `avatar` (cùng các phụ thuộc `sheet`, `tooltip`).
  - Định nghĩa đầy đủ token neobrutalism trong `src/app/globals.css` (background, foreground, border 2-3px, shadow 4px, semantic colors: primary, success, destructive, info, warning, accent; radius 4px; font Be Vietnam Pro; kiểm tra tương phản WCAG AA/AAA).
  - Tích hợp `src/styles/motion.css` cho các hiệu ứng brutalist motion.
  - Cập nhật layout trang chủ `src/app/page.tsx` với Button, Card, Badge Neobrutalism.
  - Chụp ảnh màn hình desktop & mobile tại `docs/screenshots/ui-theme-desktop.png` và `docs/screenshots/ui-theme-mobile.png`.
- Không gồm: Nghiệp vụ thư viện, câu hỏi, import hay OCR.
- Nghiệm thu:
  - Dry-run tất cả component hợp lệ trước khi thêm;
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều pass;
  - e2e tests (desktop & mobile) pass và cập nhật ảnh chụp màn hình;
  - PR mở vào `dev` với nhãn `agent:agy`.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/ui-theme
- Đã xong:
  - Khởi tạo `components.json`.
  - Dry-run thành công 100% (22 files, 6 deps) trước khi cài đặt.
  - Cài đặt đầy đủ các component BoldKit và dependencies vào `src/components/ui/`.
  - Cấu hình CSS variables và Tailwind theme trong `src/app/globals.css` theo đúng hướng dẫn neobrutalism.
  - Nâng cấp giao diện trang chủ `src/app/page.tsx` thể hiện chuẩn phong cách Neobrutalism.
  - Khóa phiên bản exact các thư viện UI mới trong `package.json`.
  - Chạy kiểm thử thành công: format (pass), lint (pass), typecheck (pass), unit tests (13/13 pass), build (pass), e2e tests (2/2 pass).
  - Tạo ảnh chụp màn hình UI desktop và mobile.
- Đang dở: Mở PR vào `dev` và chờ review/merge.
- Test hiện tại:
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warning).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (13 passed across 3 files).
  - `npm run build`: PASS.
  - `npm run test:e2e`: PASS (desktop & mobile).
  - `docker compose --env-file .env.example config --quiet`: PASS.
- Quyết định đã chốt:
  - Sử dụng toàn bộ 17 component của `@boldkit/*` đã được dry-run thẩm định.
  - Giữ thống nhất `--radius: 4px` và shadow hard `4px 4px 0 #000` cho toàn bộ giao diện.
- Việc còn lại: Mở PR vào `dev`, chờ review và merge để tiếp tục Bước 5 (`feature/library-crud`).
- Câu hỏi chưa giải quyết: Không có.

## Nhật ký bàn giao

- 2026-11-20 01:13 +07: agy khởi tạo branch `feature/ui-theme` từ `dev` (sau khi PR #3 `feature/auth-google` đã merge).
- 2026-11-20 01:17 +07: agy hoàn tất tích hợp BoldKit, token neobrutalism, kiểm thử và chụp ảnh màn hình. Sẵn sàng mở PR.
