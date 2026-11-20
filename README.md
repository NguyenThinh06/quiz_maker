# Quiz Maker

Web tạo và quản lý bộ câu hỏi cho giáo viên: đăng nhập Google, quản lý thư viện,
soạn câu hỏi thủ công, nhập Excel/CSV/JSON, chia sẻ đề công khai, làm bài và xem kết quả.

## Kiến trúc hiện tại

- Next.js 16 + React + TypeScript, Tailwind v4 và BoldKit.
- Auth.js + Google OAuth; trang riêng tư và API kiểm tra quyền tại server.
- PostgreSQL + Prisma lưu tài khoản, tài liệu đã nhập, câu hỏi và lượt làm bài.
- Import được xử lý trong ứng dụng: đọc tệp trong bộ nhớ, kiểm tra câu hỏi,
  lưu nội dung chuẩn hóa vào PostgreSQL. Không lưu bản gốc của tệp.
- Không cần MinIO, S3, Python, worker OCR hoặc model ML.

## Chạy local

Cần Node.js 24 LTS và npm. Docker Compose chỉ cần khi chạy PostgreSQL local;
ếu đã có PostgreSQL riêng thì cấu hình kết nối trực tiếp.

```powershell
Copy-Item .env.example .env
npm ci
docker compose up -d postgres
npm run db:deploy
npm run dev
```

Cấu hình `DATABASE_URL` và `DIRECT_URL` cho PostgreSQL của bạn. Với Google OAuth,
đặt `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL` và
`NEXT_PUBLIC_APP_URL` theo môi trường. Không commit `.env`.

Địa chỉ local mẫu: `http://localhost:3000`. Callback Google OAuth:
`http://localhost:3000/api/auth/callback/google`. Production dùng địa chỉ ứng dụng
thực tế trong biến môi trường và cấu hình Google. Demo credentials chỉ hoạt động
khi `NODE_ENV=development`; production sử dụng Google OAuth.

## Nhập câu hỏi

1. Vào `/import`, tải mẫu JSON, CSV hoặc Excel.
2. Điền câu hỏi, lựa chọn, đáp án và lời giải. Tối đa 10MB mỗi tệp, 2.000 câu
   mỗi lần nhập; nền tảng hosting có thể giới hạn request thấp hơn.
3. Nhập `.xlsx`, `.xls`, `.csv` hoặc `.json`. PDF, ảnh, Markdown và TXT không
   được hỗ trợ.
4. Xem/sửa nội dung JSON chuẩn hóa tại `/import/[id]`, xem trước câu hỏi, rồi
   tạo thư viện hoặc nhập vào thư viện đang có.

JSON chấp nhận một mảng câu hỏi hoặc `{ "questions": [...] }`:

```json
[
  {
    "text": "2 + 2 bằng mấy?",
    "type": "MULTIPLE_CHOICE",
    "options": [
      { "id": "A", "text": "3" },
      { "id": "B", "text": "4" }
    ],
    "correctAnswer": "B",
    "explanation": "2 + 2 = 4."
  }
]
```

Câu đúng/sai dùng `type: "TRUE_FALSE"` và `correctAnswer: "true"` hoặc `"false"`.
Excel/CSV dùng các cột trong tệp mẫu: Câu hỏi, Loại câu, Lựa chọn A/B/C/D,
Đáp án đúng, Lời giải thích. Tệp có câu hỏi hoặc đáp án không hợp lệ sẽ bị từ chối;
hệ thống không tự tạo câu hỏi/đáp án thay thế.

## Dữ liệu từ phiên bản cũ

Chạy `npm run db:deploy` trước khi dùng bản cập nhật. Migration
`20261120120000_public_quizzes` bổ sung các cột đề công khai/lượt thi khách còn
thiếu trong lịch sử migration, giữ nguyên dữ liệu nếu các cột đã được tạo trước
đó bằng `db push`. Không sửa migration cũ. Các thư viện/câu hỏi/lượt thi hiện có
được giữ nguyên.
Nội dung JSON/CSV đã lưu trong PostgreSQL vẫn đọc được, kể cả CSV do Excel cũ tạo.
Cột `sources.file_key` và enum trạng thái được giữ để tương thích; tài liệu mới
không dùng storage key. Nội dung OCR/Markdown cũ chưa đúng định dạng cần chuyển
sang JSON hoặc nhập lại bằng tệp được hỗ trợ.

Worker, API `/api/sources/[id]/ocr` và trang `/ocr/preview/[id]` đã được bỏ.
Xóa tài liệu chỉ xóa bản ghi nội dung trong PostgreSQL; câu hỏi đã tạo vẫn còn.
Ứng dụng không đọc/xóa object S3 cũ. Không có thao tác xóa bucket, Docker volume
hay dữ liệu cũ trong bản refactor này. Sau khi tự kiểm tra bản sao dữ liệu, bạn
có thể ngừng dịch vụ MinIO/OCR cũ và bỏ các biến `S3_*`, `MINIO_*`, `OCR_WORKER_URL`.

## Kiểm tra

```powershell
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
$env:NEXT_PUBLIC_APP_URL="http://localhost:3100"
$env:AUTH_URL="http://localhost:3100"
$env:AUTH_SECRET="local-ci-auth-secret-min-32-chars-long"
npm run test:e2e
docker compose --env-file .env.example config --quiet
```

Unit tests cho parser/import/source sử dụng mock DB, không cần MinIO hoặc worker.
Hai suite tích hợp library/question được đánh dấu skip khi chưa đặt
`RUN_DATABASE_TESTS=true`. Khi bật cờ, DB không sẵn sàng sẽ làm test thất bại.
CI khởi tạo PostgreSQL mới, chạy migration, bật cả hai cờ test DB và chạy e2e;
không còn bỏ qua âm thầm các thao tác DB.

E2E import thực tế cần PostgreSQL dành cho test. Đặt `E2E_DATABASE_TESTS=true`
trước khi chạy Playwright để kiểm tra nhập/sửa/tạo thư viện/nhập tiếp/xóa tài liệu
trên desktop và mobile. Test tạo tài khoản riêng có tiền tố `e2e-import-` rồi
xóa tài khoản cùng dữ liệu test trong `finally`. Các test audit dùng tiền tố
`e2e-audit-`, kiểm tra quyền, khóa tài khoản, câu hỏi và chấm điểm. Không bật các
cờ test DB với DB production.

## Phiên đăng nhập và lỗi API

Các trang dùng chung một lần đọc session trong mỗi lần render bằng React cache;
không chia sẻ cache giữa các request. Không đọc session ở Proxy rồi đọc lại tại
trang/API. Trang sửa thư viện lấy thông tin và câu hỏi cùng một thao tác Prisma;
trang khám phá đọc session và dữ liệu công khai song song.

Vai trò, trạng thái khóa và thông tin hồ sơ được đọc lại từ PostgreSQL khi xác
thực JWT; tài khoản bị xóa không giữ được phiên cũ. API từ tài khoản bị khóa trả
JSON 403. Trang riêng tư đưa người dùng về trang đăng nhập có thông báo và nút
đăng xuất. Callback đăng nhập chỉ nhận đường dẫn nội bộ.

CAPTCHA chỉ kiểm tra ở client đã được bỏ; nó không phải cơ chế xác minh phía
server. Luồng đăng nhập dùng Google OAuth và bảo vệ phiên/CSRF của Auth.js.
Không có dịch vụ CAPTCHA ngoài được cấu hình.

Với Supabase ở Tokyo, `vercel.json` đặt Functions tại `hnd1` để giảm khoảng cách
giữa ứng dụng và DB. Cấu hình có hiệu lực ở deployment mới; kiểm tra vùng runtime
qua header `X-Vercel-Id`, không suy ra từ vùng máy build. Không cần đổi `.env`
hay chuyển dữ liệu để áp dụng cấu hình vùng này.

Lỗi input trả 400, thiếu quyền trả 403, dữ liệu không tồn tại trả 404. Chi tiết
lỗi nội bộ chỉ được log ở server. Đáp án/câu hỏi được kiểm tra trên server cả
khi sửa một phần; bài nộp không nhận câu hỏi lạ, đáp án lạ, câu hỏi trùng hoặc
thời gian bắt đầu không hợp lệ. Kết quả thi khách không còn công khai khi đề
được chuyển về riêng tư.

## Dependency

Zod dùng 4.6.7. Prisma Client/CLI giữ 6.19.3 để tránh thay đổi driver/runtime;
`overrides` chỉ khóa dependency của `@prisma/config`: deepmerge-ts 8.0.2 và
effect 3.22.1. Cấu hình override được kiểm tra bằng sinh Prisma Client, schema
validation qua config loader, migration trên DB mới và các test DB thực tế.
Khi nâng Prisma, cần kiểm tra lại các override này. CI kiểm tra `npm audit`.

SheetJS được khóa ở 0.20.3 từ CDN chính thức theo
[hướng dẫn cài đặt của SheetJS](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/).
Lần cài đặt đầu cần truy cập `registry.npmjs.org` và `cdn.sheetjs.com`.

Thư mục `src/lib/import` chứa parser và decoder tệp; `src/services` chứa nghiệp vụ
và persistence; `src/app/api` xác thực và kiểm tra input; `src/components/import`
chứa UI. Các task và handoff trong `docs/tasks` ghi lại quyết định theo từng giai
đoạn; tài liệu task OCR/S3 cũ là lịch sử, không phải hướng dẫn vận hành hiện tại.
