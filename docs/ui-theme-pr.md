# feat(ui): implement neobrutalism tokens, BoldKit components, and updated layout

## Mục đích và thay đổi

Thiết lập hệ thống giao diện Neobrutalism theo đúng yêu cầu Bước 4/12 trong `docs/plan.md`.

Các thay đổi chính:

- Thêm cấu hình `components.json` cho shadcn/ui.
- Cài đặt toàn bộ bộ component Neobrutalism từ `@boldkit/*`:
  `button`, `card`, `input`, `textarea`, `label`, `badge`, `dialog`, `tabs`, `table`, `select`, `checkbox`, `radio-group`, `progress`, `dropdown-menu`, `sidebar`, `sonner`, `avatar` (cùng các phụ thuộc `sheet`, `tooltip`).
- Định nghĩa đầy đủ token Neobrutalism trong `src/app/globals.css`:
  - `--background`: kem sáng (`#FFFBEB`)
  - `--foreground`: đen (`#000000`)
  - `--border`: đen (`#000000`), độ dày 2-3px
  - `--shadow-hard`: `4px 4px 0 #000`
  - Màu nhấn semantic: `--primary` (vàng), `--success` (xanh lá), `--destructive` (đỏ), `--info` (xanh dương), `--accent` (cam đào), `--muted`, `--warning`.
  - Tỷ lệ tương phản WCAG AA/AAA đạt chuẩn cho mọi cặp chữ/nền.
- Tích hợp `src/styles/motion.css` cho các hiệu ứng brutalist motion.
- Cập nhật trang chủ `src/app/page.tsx` thể hiện chuẩn phong cách Neobrutalism với Button, Card và Badge.

## Kiểm thử

- [x] Dry-run tất cả component trước khi cài đặt (`npx shadcn@latest add ... --dry-run`).
- [x] `npm run format:check`
- [x] `npm run lint` (0 warning)
- [x] `npm run typecheck`
- [x] `npm test` (13/13 passed)
- [x] `npm run build`
- [x] `npm run test:e2e` (2 passed: desktop và mobile)
- [x] `docker compose --env-file .env.example config --quiet`

Ảnh chụp màn hình:

- Desktop: [ui-theme-desktop.png](screenshots/ui-theme-desktop.png)
- Mobile: [ui-theme-mobile.png](screenshots/ui-theme-mobile.png)

## Rủi ro, migration và cấu hình

- Không có database migration.
- Dependencies UI mới được khóa phiên bản chính xác (`--save-exact`): `clsx@2.1.1`, `tailwind-merge@3.7.0`, `class-variance-authority@0.7.1`, `radix-ui@1.8.1`, `lucide-react@1.76.0`, `sonner@2.0.8`.

## Lệnh cài đặt và domain

```sh
npx shadcn@latest add @boldkit/button @boldkit/card @boldkit/input @boldkit/textarea \
  @boldkit/label @boldkit/badge @boldkit/dialog @boldkit/tabs @boldkit/table \
  @boldkit/select @boldkit/checkbox @boldkit/radio-group @boldkit/progress \
  @boldkit/dropdown-menu @boldkit/sidebar @boldkit/sonner @boldkit/avatar --yes
```

Domain sử dụng: `registry.npmjs.org`, `ui.shadcn.com`.

## Review và merge

- Base: `dev`
- Head: `feature/ui-theme`
- Nhãn: `agent:agy`
- Người điều hành hoặc Codex review trước khi squash merge vào `dev`.
