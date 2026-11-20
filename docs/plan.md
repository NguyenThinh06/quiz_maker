> Cập nhật phạm vi sản phẩm ngày 2026-11-20 theo người điều hành:
> chỉ giữ nhập Excel/CSV/JSON và soạn thủ công; bỏ PDF/ảnh/OCR, MinIO/S3,
> Python worker và model ML. Nội dung nhập lưu trong PostgreSQL, không giữ
> tệp gốc. Phần OCR/S3 bên dưới là kế hoạch lịch sử đã được thay thế.
> Spec hiện tại: `docs/tasks/refactor-structured-import.md`; vận hành: README.
> Theo chỉ thị cùng phiên, task sửa/refactor hiện tại làm trực tiếp trên main.

# Nhiệm vụ: Xây dựng MVP web tạo & quản lý bài kiểm tra

Repo: https://github.com/NguyenThinh06/quiz_maker.git

Bạn là senior software engineer. Hãy làm MVP theo đúng quy trình git và chất lượng code dưới đây. Không được đẩy code thẳng lên `main` hoặc `dev`.

Giai đoạn này chỉ làm việc chạy local và CI trên GitHub. Chưa triển khai (deploy) lên môi trường nào; phần triển khai sẽ được giao sau.

## 0. Kiểm tra trạng thái ban đầu (bắt buộc làm trước)
- Chạy `git status`, `git branch -a`, `git log --oneline -20`.
- Đọc README, cấu trúc thư mục và file cấu hình (package.json, pyproject.toml, ...) nếu có.
- Đọc `AGENTS.md` ở gốc repo nếu có.
- Nếu repo đã có code: ghi lại những gì đang có, không ghi đè. Nếu repo trống: khởi tạo theo mục 4.
- Báo cáo ngắn trước khi bắt đầu feature đầu tiên: trạng thái repo, nhánh hiện tại, và kế hoạch.

## 1. Sản phẩm MVP
Web cho giáo viên tạo và quản lý bài kiểm tra:
- Đăng nhập bằng Google. Có hai vai trò: `user` (giáo viên) và `admin`.
- Dashboard hiển thị danh sách thư viện (library) của người dùng.
- Import tài liệu (PDF/ảnh) → OCR → xem trước và sửa văn bản → tạo bài kiểm tra → lưu thành một thư viện theo chủ đề, tên do người dùng đặt.
- Trong thư viện: thêm, sửa, xóa câu hỏi thủ công (trắc nghiệm, đúng/sai), có đáp án và giải thích.
- Làm bài trắc nghiệm, chấm điểm, lưu lịch sử làm bài.
- Admin: xem danh sách người dùng, khóa/mở tài khoản.

Ngoài phạm vi MVP (không làm): sinh câu hỏi bằng AI, chia sẻ lớp học, kho công khai, triển khai lên môi trường thật.

## 2. Stack
- Frontend: Next.js + TypeScript + Tailwind CSS v4
- UI: shadcn/ui + BoldKit, giao diện neobrutalism (chi tiết ở mục 2b)
- Auth: Auth.js (provider Google)
- DB: PostgreSQL + Prisma hoặc Drizzle; migration có version. Chạy local bằng Docker Compose.
- Storage: S3-compatible (MinIO khi chạy local) cho file gốc
- OCR: worker riêng (FastAPI + Tesseract với `vie`, `fra`); chạy nền qua hàng đợi
- Testing: Vitest (unit), Playwright (e2e cho luồng chính)
- Lint/format: ESLint, Prettier; TypeScript strict mode

Chọn phiên bản ổn định mới nhất, ghi rõ trong README.

### Cấu hình và domain
- Không hard-code domain hay địa chỉ server trong code. Đọc từ biến môi trường `NEXT_PUBLIC_APP_URL` và `AUTH_URL`.
- Hiện tại chạy ở `http://localhost:3000`. Chưa có domain riêng; sau này chỉ đổi biến môi trường và redirect URI của Google.
- Mọi biến môi trường được liệt kê trong `.env.example` (chỉ tên và ví dụ không nhạy cảm). Không commit `.env`.

## 2b. UI: bộ component neobrutalism (BoldKit)

Dùng BoldKit làm nguồn component chính. BoldKit là thư viện neubrutalism cho React, xây trên shadcn/ui, cài qua CLI của shadcn nên code nằm trong `src/components/ui/`, sửa được trực tiếp.

### Cài đặt
```bash
# Khởi tạo shadcn (nếu chưa có components.json)
npx shadcn@latest init

# Cài các component cần dùng cho MVP
npx shadcn@latest add @boldkit/button @boldkit/card @boldkit/input @boldkit/textarea \
  @boldkit/label @boldkit/badge @boldkit/dialog @boldkit/tabs @boldkit/table \
  @boldkit/select @boldkit/checkbox @boldkit/radio-group @boldkit/progress \
  @boldkit/dropdown-menu @boldkit/sidebar @boldkit/sonner @boldkit/avatar
```

Trước khi cài một component, chạy `npx shadcn@latest add @boldkit/<tên> --dry-run` để xem file sẽ được tạo. Nếu tên nào không tồn tại, dừng lại và báo, không tự đoán tên khác. Không cài component không dùng đến.

Nếu BoldKit không đủ component cho một màn hình, dùng bản shadcn thường và tự chỉnh class neobrutalism. Không tự viết lại component đã có sẵn trong BoldKit.

Phương án dự phòng: `ekmas/neobrutalism-components` (Tailwind + shadcn, MIT). Ít component hơn và cập nhật lần cuối tháng 10/2025; chỉ dùng khi BoldKit không cài được.

### Token neobrutalism (làm trong feature `ui-theme`)
Định nghĩa trong `globals.css` dưới dạng CSS variables, không hard-code màu trong component:
- `--background`: kem sáng (ví dụ `#FFFBEB`)
- `--foreground`: đen (`#000`)
- `--border`: đen, độ dày 2–3px, áp dụng cho mọi control
- `--shadow-hard`: `4px 4px 0 #000`; khi hover giảm xuống `2px 2px 0 #000`; khi nhấn dùng `0 0 0 #000` kèm dịch xuống 4px
- Màu nhấn, mỗi màu có một nghĩa cố định:
  - `--primary`: hồng hoặc vàng (hành động chính)
  - `--success`: xanh lá (đúng, đã hoàn thành)
  - `--destructive`: đỏ (sai, xóa)
  - `--info`: xanh dương (đang làm, thông tin)
- Bo góc: `--radius` từ 0 đến 8px; thống nhất một giá trị cho cả dự án.
- Font: một họ chữ có dấu tiếng Việt tốt (ví dụ Be Vietnam Pro hoặc Archivo), dùng cho cả tiêu đề và nội dung.

Kiểm tra tỷ lệ tương phản WCAG AA cho mọi cặp màu nền–chữ trước khi merge. Focus ring phải thấy rõ, không được bỏ outline.

### Ánh xạ component → màn hình
| Màn hình | Component BoldKit | Ghi chú |
|---|---|---|
| Đăng nhập | Button, Card | Một nút "Đăng nhập bằng Google" nổi bật |
| Dashboard | Card, Badge, Button | Card thư viện hiển thị số câu và ngày sửa |
| Thư viện | Table hoặc Card grid, Input, DropdownMenu | Tìm kiếm và sắp xếp |
| Import | Card, Progress, Sonner (toast) | Khung kéo thả là component tự viết, dùng Card làm vỏ |
| Xem trước OCR | Textarea, Tabs, Button | Tabs theo trang nếu có nhiều trang |
| Soạn câu hỏi | Dialog, Select, RadioGroup, Checkbox, Label | Dialog cho thêm/sửa câu |
| Làm bài | RadioGroup, Progress, Dialog | Dialog xác nhận nộp bài |
| Kết quả | Card, Progress, Table | Bảng câu sai |
| Admin | Sidebar, Table, Avatar, Dialog | Dialog xác nhận khóa tài khoản |

Component tự viết (không có trong BoldKit): khung kéo thả file, trình hiển thị câu hỏi khi làm bài. Dùng token ở trên, không tự đặt màu mới.

### Quy tắc khi dùng UI
- Không sửa file trong `src/components/ui/` trừ khi cần thay đổi theme; nếu sửa, ghi rõ trong commit message.
- Mỗi PR ảnh hưởng UI có ảnh chụp màn hình các màn hình bị ảnh hưởng.
- Chỉ dùng Tailwind class và token; không dùng style inline.
- Giữ hướng neobrutalism ở mọi màn hình. Không trộn với kiểu bo tròn mềm của shadcn mặc định trên cùng một màn hình.

## 3. Quy trình git (bắt buộc)

### Nhánh
- `main`: luôn ở trạng thái ổn định. Chỉ nhận code qua PR từ `dev` (hoặc hotfix).
- `dev`: nhánh tích hợp. Mọi feature merge vào đây trước.
- `feature/<phạm-vi>-<mô-tả>`: ví dụ `feature/auth-google`, `feature/library-crud`, `feature/ocr-worker`. Luôn tạo từ `dev` mới nhất.
- `fix/<mô-tả>`: sửa lỗi nhỏ trên `dev`.
- `hotfix/<mô-tả>`: tạo từ `main`, merge về cả `main` và `dev`.
- `release/<version>` (tùy chọn): dùng khi cần ổn định trước khi merge vào `main`.

### Quy tắc
1. Không commit trực tiếp lên `main` hoặc `dev`.
2. Mỗi feature là một nhánh và một PR riêng, nhỏ (lý tưởng dưới ~400 dòng thay đổi, không tính lock file và file sinh tự động).
3. Trước khi mở PR: merge `dev` mới nhất vào nhánh feature, chạy lint, typecheck, test, build. Không mở PR nếu CI đỏ.
4. PR vào `dev` dùng **squash merge**; tiêu đề PR theo Conventional Commits.
5. PR từ `dev` vào `main` dùng **merge commit** (không squash) để giữ lịch sử release; sau khi merge, gắn tag `vX.Y.Z` theo SemVer và cập nhật CHANGELOG.
6. Xóa nhánh feature sau khi merge.
7. Không force push lên `dev` hoặc `main`. Force push lên nhánh feature của mình chỉ dùng `--force-with-lease`.

### Commit
Conventional Commits, dùng tiếng Anh hoặc tiếng Việt nhất quán trong toàn repo:
- `feat(auth): add Google sign-in`
- `fix(ocr): handle empty PDF pages`
- `test(library): cover create and delete`
- `chore(ci): add lint workflow`
- `docs(readme): add setup steps`

Mỗi commit là một thay đổi có nghĩa, build và test được. Không commit `.env`, secret, file build hay `node_modules`. Commit tạm thời để checkpoint dùng tiền tố `wip:` và phải được squash trước khi mở PR (xem mục 8).

### Pull Request
Mô tả PR gồm: mục đích, thay đổi chính, cách kiểm thử, ảnh chụp màn hình nếu có UI, rủi ro và migration (nếu có), biến môi trường mới (nếu có), các lệnh cài đặt và domain đã dùng (nếu có). Checklist: lint pass, test pass, build pass, không có secret, đã cập nhật README/docs nếu cần.

### CI (thiết lập trong `chore/bootstrap`)
GitHub Actions chạy trên mọi PR vào `dev` và `main`: install, lint, typecheck, test unit, build. Chạy e2e (Playwright) trên PR vào `main`. CI chỉ chạy trên GitHub-hosted runner (`ubuntu-latest`), không dùng runner tự host.

### Branch protection (gợi ý cho chủ repo)
`main` và `dev`: bắt buộc PR, bắt buộc CI pass, bắt buộc ít nhất 1 approve, cấm force push, cấm xóa nhánh.

## 4. Thứ tự feature
1. `chore/bootstrap`: khởi tạo project, lint, format, CI, README, `.env.example`, `AGENTS.md`, Docker Compose cho Postgres và MinIO local, trang chủ và `/api/health`
2. `feature/db-schema`: Prisma/Drizzle, bảng users, libraries, sources, questions, attempts, attempt_answers
3. `feature/auth-google`: đăng nhập Google, session, vai trò user/admin, middleware bảo vệ route
4. `feature/ui-theme`: token neobrutalism, layout, cài các component BoldKit cần dùng
5. `feature/library-crud`: dashboard, tạo/sửa/xóa thư viện
6. `feature/question-manual`: thêm/sửa/xóa câu hỏi trong thư viện
7. `feature/import-upload`: upload file lên storage, tạo bản ghi source
8. `feature/ocr-worker`: worker OCR, trạng thái job, màn hình xem trước và sửa văn bản
9. `feature/quiz-take`: làm bài, chấm điểm, lưu attempt
10. `feature/results`: lịch sử và kết quả
11. `feature/admin`: danh sách người dùng, khóa/mở tài khoản
12. `chore/release-mvp`: hoàn thiện README, CHANGELOG, tag `v0.1.0`, merge `dev` → `main`

Với mỗi feature: tạo nhánh từ `dev` → code và test → commit → push → mở PR vào `dev` → chờ CI → tự review diff → báo cáo cho người điều hành để merge. Báo lại sau mỗi PR (link PR, tóm tắt 2–3 dòng).

## 5. Tiêu chuẩn code
- Tách rõ: UI, use-case/service, truy cập dữ liệu, worker OCR. Không gọi DB trực tiếp từ component.
- Validate input ở ranh giới (API route, form) bằng Zod hoặc tương đương.
- Kiểm tra quyền ở server cho mọi thao tác: user chỉ thấy và sửa thư viện của mình; chỉ admin vào được màn hình admin.
- Không lộ lỗi nội bộ ra client; log có cấu trúc ở server.
- Biến môi trường qua `.env.example`; không hard-code secret, domain hay địa chỉ server.
- Migration là file có version; không sửa tay DB. Migration phải tương thích ngược với phiên bản code trước đó (thêm cột trước, bỏ cột sau qua hai PR nếu cần).
- Test: unit cho logic chấm điểm, validation, phân quyền; e2e cho luồng đăng nhập → tạo thư viện → làm bài.
- Accessibility: focus rõ ràng, label cho mọi form, tương phản đạt WCAG AA.
- Không thêm dependency khi không cần; ghi lý do khi thêm.
- Không viết comment giải thích điều hiển nhiên; chỉ comment khi có lý do không hiển nhiên.
- Seed dữ liệu (nếu có) phải idempotent và chỉ dùng dữ liệu giả.

## 6. Định nghĩa "xong" cho MVP
- Luồng chính chạy được trên local: đăng nhập → import → OCR → sửa → tạo thư viện → làm bài → xem kết quả.
- CI xanh trên `main`, có tag `v0.1.0` và CHANGELOG.
- README có: giới thiệu, cách cài, biến môi trường, cách chạy Docker Compose, cách chạy test, cách chạy worker OCR.
- Không có secret trong lịch sử git.

## 7. Câu hỏi cần hỏi người điều hành
Nếu cần quyết định, hỏi một lần và gom thành một danh sách; không hỏi lặp lại. Nếu không có câu trả lời, chọn phương án mặc định hợp lý và ghi rõ trong README.

## 8. Phân công và bàn giao giữa các agent

Dự án được làm bởi Codex và Antigravity CLI (`agy`). Quy tắc chung nằm trong `AGENTS.md` ở gốc repo; mọi agent phải đọc file này trước khi làm việc. Các quy tắc git ở mục 3 áp dụng cho cả hai.

### Phạm vi và quyền sửa file
- Trước khi bắt đầu một task, đọc spec tại `docs/tasks/<tên-task>.md`. Không có spec thì dừng và hỏi.
- Chỉ sửa file trong phạm vi task. Cần sửa file ngoài phạm vi thì dừng và báo.
- Không sửa `package.json`, `globals.css`, migration đã merge, hoặc `.github/workflows/` trừ khi task yêu cầu rõ.
- File chung (`package.json`, `globals.css`, schema DB) do task `chore/*` hoặc `feature/db-schema` sở hữu, và phải được merge vào `dev` trước khi các task khác dùng.
- Khi cài package hoặc component BoldKit, ghi lệnh và domain đã dùng vào mô tả PR.

### Sở hữu task và chạy song song
- Mỗi task chỉ có một agent sở hữu tại một thời điểm. Ghi tên agent vào mục "Agent hiện tại" trong `docs/tasks/<task>.md` khi bắt đầu.
- Không sửa nhánh của task đang do agent khác sở hữu.
- Có thể chạy song song các task khác nhau, miễn là chúng không sửa cùng file.
- Mở PR vào `dev` với nhãn `agent:codex` hoặc `agent:agy`.
- Agent không được review PR do chính nó viết.
- Không tự merge PR.

### Checkpoint và bàn giao
- Checkpoint sau mỗi bước nhỏ có thể chạy test: commit `wip:` và cập nhật handoff. Không đợi đến khi gần hết token.
- Khi dừng giữa chừng, không commit phần đang làm dở làm hỏng test vào trạng thái "đang chạy được"; ghi rõ trong handoff. Sau đó cập nhật `docs/tasks/<task>.md` theo mẫu, đẩy nhánh lên, và báo lại trạng thái.
- Khi nhận bàn giao: đọc `docs/tasks/<task>.md` và `AGENTS.md`, checkout đúng nhánh, chạy test để xác nhận trạng thái, ghi "đã nhận bàn giao bởi <agent>, ngày giờ" vào handoff, rồi mới sửa code.
- Không làm lại từ đầu những phần đã xong và đã có test.
- Trước khi mở PR, squash các commit `wip:` thành các commit có ý nghĩa theo Conventional Commits.

Mẫu handoff trong `docs/tasks/<task>.md`:

```markdown
## Trạng thái
- Agent hiện tại: codex | agy | chưa ai
- Nhánh: feature/...
- Đã xong:
  - ...
- Đang dở (file, hàm, vị trí cụ thể):
  - ...
- Test hiện tại: pass | fail (chi tiết)
- Lệnh đã chạy và kết quả quan trọng:
  - ...
- Quyết định đã chốt (và lý do):
  - ...
- Việc còn lại:
  - ...
- Câu hỏi chưa giải quyết:
  - ...

## Nhật ký bàn giao
- [ngày giờ] codex → agy: lý do, phần đã commit
```

### Review
- PR do Codex viết được review bởi agy hoặc người điều hành.
- PR do agy viết được review bởi Codex hoặc người điều hành.
- Review cần kiểm tra: phân quyền ở server, validation ở ranh giới, không có secret, không hard-code domain, test bao phủ logic chính.

### Sandbox và mạng
Các agent có thể chạy trong sandbox không có mạng. Các lệnh sau có thể thất bại: `npm install`, `npx shadcn@latest add`, `pip install`, `git push`. Khi gặp lỗi này, không tự tắt sandbox; báo lại để người điều hành cho phép domain cần thiết hoặc duyệt lệnh. Có thể chạy trước các lệnh cài đặt một lần để giảm rủi ro này.