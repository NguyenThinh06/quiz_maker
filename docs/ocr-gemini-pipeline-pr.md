# feat(import): integrate DeepDoc + VietOCR and Google Gemini AI quiz pipeline

## Mục đích và thay đổi

Triển khai trọn vẹn pipeline nhập đề thi từ **PDF & Ảnh chụp** kết hợp **DeepDoc + VietOCR** (chuẩn bị deploy **Google Cloud Run**) và **Google Gemini API** (Structured Output JSON + KaTeX), đồng thời giữ nguyên 100% luồng nhập Excel/CSV/JSON hiện có.

Các thay đổi chính:

- **Giai đoạn 1 & 1.5 (OCR Worker & Cloud Run):**
  - Khôi phục và nâng cấp `worker/` (`FastAPI`, `DeepDoc DBNet ONNX`, `VietOCR vgg_seq2seq`), bổ sung `pypdfium2`, EXIF rotation, threadpool execution, `OCR_WORKER_SECRET` auth và hỗ trợ Cloudflare R2.
  - Tối ưu `docker/ocr.Dockerfile` sử dụng PyTorch CPU-only (`--index-url https://download.pytorch.org/whl/cpu`), bổ sung `.gcloudignore` và hướng dẫn deploy **Google Cloud Run** (`us-central1` Always Free) tại `worker/README.md`.
- **Giai đoạn 2 (Google Gemini AI Parser):**
  - Tạo `src/services/ai-parser.service.ts` dùng Gemini Structured Output (`gemini-3.5-flash-lite` + fallback chain) nhận diện 3 loại câu hỏi (`MULTIPLE_CHOICE`, `TRUE_FALSE` đơn và 4 ý THPT, `SHORT_ANSWER`) và chuẩn hóa công thức toán KaTeX qua `normalizeMath`.
  - Hỗ trợ Hybrid Multimodal fallback qua Gemini Vision khi worker OCR ngoài chưa cấu hình hoặc tạm gián đoạn.
- **Giai đoạn 3 (R2 Storage & API Routes):**
  - Mở rộng `src/lib/storage/r2.ts` (lưu/đọc/xóa file tạm `ocr-sources/`), `src/lib/validations/source.ts` (chấp nhận `.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`).
  - Xây dựng `src/services/ocr.service.ts`, `POST /api/sources/[id]/ocr`, `POST /api/sources/[id]/parse-ai`, và cập nhật `PUT /api/sources/[id]/content` (`stage: "ocr" | "json"`). Tự động xóa file tạm trên R2 sau khi hoàn tất phân tích AI.
- **Giai đoạn 4 (UI/UX Neobrutalism):**
  - Nâng cấp `/import` (`src/components/import/import-client.tsx`) và `/import/[id]` (`src/components/import/source-preview-client.tsx`) với quy trình 3 bước rõ ràng, cho phép sửa văn bản OCR thô trước khi gọi Gemini AI, và hiển thị trực quan câu hỏi KaTeX + 4 ý Đúng/Sai trước khi tạo thư viện.

## Kiểm thử

- [x] `python -m pytest worker/tests -v` (12 passed, bao gồm kiểm thử nhận diện tiếng Việt thực tế PNG/PDF)
- [x] `npm run format:check`
- [x] `npm run lint` (0 errors, 0 warnings)
- [x] `npm run typecheck`
- [x] `npm test` (37 files passed / 2 skipped, 240 tests passed / 17 skipped)
- [x] `npm run build` (Next.js 16.4.6 production build)
- [x] `npx playwright test` (`import.spec.ts`, `import-ocr.spec.ts`, `auth-routing.spec.ts`, `bootstrap.spec.ts` — 8/8 passed Desktop & Mobile)
- [x] `docker compose --env-file .env.example config --quiet`

## Ảnh chụp giao diện (Screenshots)

- `docs/screenshots/import-desktop.png`, `docs/screenshots/import-mobile.png`
- `docs/screenshots/import-ocr-step1-desktop.png`, `docs/screenshots/import-ocr-step1-mobile.png`
- `docs/screenshots/import-ocr-step2-desktop.png`, `docs/screenshots/import-ocr-step2-mobile.png`
- `docs/screenshots/import-ocr-step3-desktop.png`, `docs/screenshots/import-ocr-step3-mobile.png`

## Biến môi trường & Hạ tầng

- `GEMINI_API_KEY`: API key lấy từ Google AI Studio.
- `GEMINI_MODEL`: Mặc định `gemini-3.5-flash-lite`.
- `OCR_WORKER_URL`: URL dịch vụ OCR (local `http://localhost:8000` hoặc URL Google Cloud Run sau khi deploy).
- `OCR_WORKER_SECRET`: Chuỗi bí mật bảo vệ endpoint `/ocr/*` giữa Next.js và Cloud Run.
- Không có DB migration mới. Không cài thêm npm dependency mới.
