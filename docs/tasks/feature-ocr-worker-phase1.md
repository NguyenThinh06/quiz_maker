# feature/ocr-worker-phase1

## Spec

- Mục tiêu (Giai đoạn 1 trong `ocr-llm-pipeline-plan.md`):
  - Tái cấu hình và nâng cấp OCR Worker Python FastAPI (`DeepDoc + VietOCR`) từ nhánh lịch sử `origin/feature/ocr-worker` lên nền mã nguồn hiện tại (`main`).
  - Khắc phục các lỗi tồn đọng ở bản cũ: bổ sung `pypdfium2` cho `pdfplumber.to_image()`, sửa lỗi `pyclipper` inhomogeneous array, bỏ `eval()` trong tiền xử lý, không block event loop của FastAPI khi OCR, bỏ chuỗi giả `"Sample OCR text"`, hỗ trợ EXIF rotation cho ảnh chụp điện thoại, hỗ trợ xác thực `OCR_WORKER_SECRET` và kết nối Cloudflare R2.
  - Cấu hình `docker/ocr.Dockerfile`, `.dockerignore`, `compose.yaml` để chạy Docker Compose cục bộ lẫn triển khai lên Hugging Face Spaces (Docker Space miễn phí 16GB RAM CPU).
  - Cập nhật `.env.example` và `.env` với `OCR_WORKER_URL`, `OCR_WORKER_PORT` và `OCR_WORKER_SECRET`.
- Phạm vi:
  - `worker/` (`__init__.py`, `main.py`, `ocr.py`, `requirements.txt`, `README.md`, `deepdoc/*`, `models/det.onnx`, `tests/test_worker.py`).
  - `docker/ocr.Dockerfile`, `.dockerignore`, `compose.yaml`.
  - `.env.example` (và `.env` local).
  - `docs/tasks/feature-ocr-worker-phase1.md`.
- Không gồm (làm ở Giai đoạn 2–4):
  - `src/services/ai-parser.service.ts` (LLM JSON structured output).
  - API routes Next.js (`/api/sources/[id]/ocr`, `/api/sources/[id]/parse-ai`, `/api/sources/[id]/commit`) và giao diện `/import` (sẽ thực hiện ở các giai đoạn tiếp theo).
- Nghiệm thu:
  - `pytest worker/tests` pass;
  - Kiểm thử trực tiếp DeepDoc + VietOCR trích xuất văn bản tiếng Việt từ ảnh/PDF;
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều pass;
  - `docker compose --env-file .env.example config --quiet` pass.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/ocr-worker-phase1 (tạo từ `main`)
- Đã xong:
  - Khôi phục `worker/models/det.onnx` và nâng cấp toàn bộ `worker/` (`deepdoc/*`, `ocr.py`, `main.py`, `requirements.txt`, `README.md`).
  - Sửa `.dockerignore` (mở quyền cho `docker/ocr.Dockerfile` và `worker/`, bỏ qua weights `.pth` và cache Python).
  - Nâng cấp `docker/ocr.Dockerfile` (hỗ trợ `${PORT:-8000}`, non-root permission `chmod -R a+rX /app` cho Hugging Face Spaces).
  - Cập nhật `compose.yaml` thêm service `ocr-worker` với healthcheck và cấu hình biến môi trường.
  - Cập nhật `.env.example` và `.env` với `OCR_WORKER_URL`, `OCR_WORKER_PORT`, `OCR_WORKER_SECRET`.
  - Viết 12 test cases trong `worker/tests/test_worker.py` kiểm thử auth secret, API endpoints, postprocess, DBNet detection, và nhận diện tiếng Việt thực tế trên ảnh PNG & PDF.
- Đang dở: Chờ review PR hoặc triển khai tiếp Giai đoạn 2 (LLM Structured Output Parser).
- Test hiện tại:
  - `python -m pytest worker/tests -v`: PASS (12 passed, bao gồm kiểm thử nhận diện tiếng Việt thực tế với DeepDoc + VietOCR trên PNG và PDF).
  - Khởi động thực tế ASGI `uvicorn worker.main:app` và gọi `GET /health`: 200 OK.
  - `npm run format:check`: PASS.
  - `npm run lint`: PASS (0 warnings).
  - `npm run typecheck`: PASS.
  - `npm test`: PASS (35 files passed, 2 skipped; 226 passed, 17 skipped).
  - `npm run build`: PASS.
  - `docker compose --env-file .env.example config --quiet`: PASS (lưu ý chưa build Docker image do Docker Desktop daemon chưa bật trên máy local).
- Quyết định đã chốt:
  - Tách nhánh từ `main` (`0013201`) thay vì `dev` vì toàn bộ các PR gần đây (bao gồm `feature/auth-turnstile-otp`, `math-katex`, `question-images-r2`) đều được merge trên `main`.
  - Hỗ trợ bảo vệ endpoint `/ocr/*` bằng `OCR_WORKER_SECRET` (header `X-OCR-Secret` hoặc `Authorization: Bearer`) để an toàn khi host public trên Hugging Face Spaces.
  - Thêm `pypdfium2>=4.30.0` vào `worker/requirements.txt` để `pdfplumber` render được PDF scan sang ảnh.
- Việc còn lại:
  - Mở PR từ `feature/ocr-worker-phase1` vào `main` (hoặc đồng bộ `dev` trước theo quyết định của operator).
  - Sang Giai đoạn 2: Tích hợp LLM Structured Output (`ai-parser.service.ts`).
- Câu hỏi chưa giải quyết: Không có.
