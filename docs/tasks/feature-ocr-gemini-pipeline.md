# feature/ocr-gemini-pipeline

## Spec

- Mục tiêu (Giai đoạn 1.5 → Giai đoạn 5 trong `ocr-llm-pipeline-plan.md`):
  - **Giai đoạn 1.5:** Tối ưu `docker/ocr.Dockerfile` dùng PyTorch CPU-only (giảm image cho Google Cloud Run), bổ sung `.gcloudignore` và hướng dẫn/lệnh `gcloud run deploy` trong `worker/README.md`.
  - **Giai đoạn 2:** Xây dựng `src/services/ai-parser.service.ts` tích hợp **Google Gemini API** (`gemini-3.5-flash-lite` mặc định + fallback `gemini-flash-latest` / `gemini-3-flash-preview` / `gemini-3.8-flash`) với Structured Output JSON Schema cho 3 loại câu hỏi (`MULTIPLE_CHOICE`, `TRUE_FALSE`, `SHORT_ANSWER`) và chuẩn hóa công thức toán KaTeX (`normalizeMath`); hỗ trợ Hybrid Multimodal fallback khi không có OCR worker ngoài.
  - **Giai đoạn 3:** Mở rộng `src/lib/storage/r2.ts` (lưu/đọc/xóa tệp nguồn tạm trên R2 dưới `ocr-sources/`), `src/lib/validations/source.ts` (hỗ trợ `.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`), `src/services/source.service.ts`, `src/services/ocr.service.ts` và các API routes `/api/sources/[id]/ocr`, `/api/sources/[id]/parse-ai`, `PUT /api/sources/[id]/content` (`stage: "ocr" | "json"`).
  - **Giai đoạn 4:** Nâng cấp `/import` (`ImportClient`) và `/import/[id]` (`SourcePreviewClient`) với quy trình Neobrutalism cho PDF/Ảnh (Upload $\rightarrow$ DeepDoc + VietOCR $\rightarrow$ Sửa văn bản thô $\rightarrow$ Gemini AI phân tích câu hỏi KaTeX $\rightarrow$ Tạo thư viện), giữ nguyên 100% luồng Excel/CSV/JSON hiện có.
  - **Giai đoạn 5:** Unit tests (Vitest), E2E tests (Playwright Desktop & Mobile + screenshots), kiểm thử đầu-cuối với Gemini API thật và worker OCR local, chạy đầy đủ format, lint, typecheck, build.
- Không gồm: Thay đổi schema database (tái sử dụng hoàn toàn `Source`, `Library`, `Question` hiện tại).

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/ocr-gemini-pipeline (tách từ `feature/ocr-worker-phase1`)
- Đã xong:
  - Hoàn tất Giai đoạn 1.5: `docker/ocr.Dockerfile` (CPU-only PyTorch wheels), `.gcloudignore`, `worker/README.md` (lệnh deploy Google Cloud Run `us-central1`), `.env.example` (`GEMINI_API_KEY`, `GEMINI_MODEL`).
  - Hoàn tất Giai đoạn 2: `src/services/ai-parser.service.ts` + 5 unit tests (`src/services/ai-parser.service.test.ts`).
  - Hoàn tất Giai đoạn 3: `src/lib/storage/r2.ts`, `src/lib/validations/source.ts`, `src/services/source.service.ts`, `src/services/ocr.service.ts`, API routes `/api/sources/[id]/ocr`, `/api/sources/[id]/parse-ai`, cập nhật `/api/sources` & `/api/sources/[id]/content` + 6 unit tests trong `src/services/ocr.service.test.ts` + cập nhật tests trong `source.test.ts` & `route.test.ts`.
  - Hoàn tất Giai đoạn 4: `src/app/import/[id]/page.tsx`, `src/components/import/import-client.tsx`, `src/components/import/source-preview-client.tsx` (hỗ trợ PDF/Ảnh, nén ảnh phía client giữ nét chữ OCR, quy trình 3 bước, hiển thị 4 ý Đúng/Sai THPT 2025 + KaTeX `MathText`, responsive mobile).
  - Hoàn tất Giai đoạn 5: Cập nhật `tests/e2e/import.spec.ts`, thêm `tests/e2e/import-ocr.spec.ts`, chụp đầy đủ screenshots Desktop/Mobile và kiểm tra trực quan từng màn hình.
- Đang dở: Sẵn sàng mở PR (bao gồm toàn bộ Giai đoạn 1 → 5) và để operator chạy 1 lệnh `gcloud run deploy` trên Google Cloud Shell lấy `OCR_WORKER_URL`.
- Test hiện tại:
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warnings).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (37 test files passed, 2 skipped; 240 tests passed, 17 skipped).
  - `npm run build`: PASS (Next.js 16.4.6 Turbopack).
  - `npx playwright test tests/e2e/import.spec.ts tests/e2e/import-ocr.spec.ts tests/e2e/auth-routing.spec.ts tests/e2e/bootstrap.spec.ts` (trên production build port 3100 với `E2E_DATABASE_TESTS=true`): PASS (8/8 passed Desktop & Mobile).
  - Real pipeline check: Ảnh đề thi tiếng Việt $\rightarrow$ `DeepDoc + VietOCR` (`process_file_data`) $\rightarrow$ `Google Gemini API` (`gemini-3.5-flash-lite`) trích xuất JSON chuẩn xác 100%.
- Quyết định đã chốt:
  - Chọn `gemini-3.5-flash-lite` làm model mặc định (~1.8s phản hồi) kèm chuỗi fallback tự động `["gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-3.8-flash"]` khi gặp lỗi quá tải tạm thời (503/429).
  - Dùng `CLOUDFLARE_R2` (`ocr-sources/`) lưu tệp tạm khi xử lý OCR và tự xóa ngay sau khi Gemini AI phân tích hoàn tất (`COMPLETED`).
  - Hỗ trợ chế độ Hybrid: ưu tiên `OCR_WORKER_URL` (Cloud Run DeepDoc + VietOCR), tự dự phòng sang Gemini Vision nếu worker chưa bật.
- Việc còn lại:
  - Operator mở Google Cloud Shell chạy lệnh `gcloud run deploy` trong `worker/README.md` để lấy `OCR_WORKER_URL` điền vào `.env` và Vercel (hoặc chạy với Hybrid Gemini Vision nếu chưa deploy Cloud Run).
- Câu hỏi chưa giải quyết: Không có.
