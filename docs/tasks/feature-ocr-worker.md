# feature/ocr-worker

## Spec

- Mục tiêu: Xây dựng worker OCR độc lập (FastAPI + Tesseract hỗ trợ tiếng Việt và tiếng Pháp), quy trình quản lý trạng thái job, API xử lý OCR, màn hình xem trước và chỉnh sửa văn bản OCR, cùng tính năng chuyển đổi văn bản bóc tách thành thư viện câu hỏi trắc nghiệm.
- Phạm vi:
  - Worker Python FastAPI trong thư mục `worker/`:
    - `worker/main.py`: Ứng dụng FastAPI với các endpoint `GET /health` và `POST /ocr/process`.
    - `worker/ocr.py`: Xử lý bóc tách tài liệu từ PDF và hình ảnh (PNG, JPEG, WebP) sử dụng `pypdf`, `Pillow`, `pytesseract` với các ngôn ngữ `vie` (tiếng Việt), `fra` (tiếng Pháp), `eng` (tiếng Anh).
    - `worker/requirements.txt`: Danh sách phụ thuộc tối thiểu cần thiết (`fastapi`, `uvicorn`, `pypdf`, `pillow`, `pytesseract`, `python-multipart`, `pytest`, `httpx`).
    - `worker/tests/test_worker.py`: Unit tests kiểm tra API health và xử lý văn bản của worker.
    - `docker/ocr.Dockerfile`: Dockerfile đa tầng cài đặt Python, Tesseract OCR và các gói ngôn ngữ `tesseract-ocr-vie`, `tesseract-ocr-fra`.
  - Next.js Service & API:
    - `src/services/ocr.service.ts`:
      - `processOcrJob(sourceId, userId, language)`: Gọi worker OCR (với fallback tích hợp bóc tách PDF text), cập nhật trạng thái `SourceStatus` (`PENDING` -> `PROCESSING` -> `COMPLETED`/`FAILED`), lưu `rawText`.
      - `updateSourceText(sourceId, userId, text)`: Giáo viên lưu bản chỉnh sửa văn bản sau OCR.
      - `createLibraryFromOcr(sourceId, userId, libraryName, topic)`: Tự động phân tích văn bản (bóc tách câu hỏi và các lựa chọn A, B, C, D) và tạo bản ghi Thư viện + Câu hỏi.
    - Endpoints:
      - `POST /api/sources/[id]/ocr`: Kích hoạt job OCR.
      - `GET /api/sources/[id]/ocr`: Lấy trạng thái xử lý và nội dung OCR.
      - `PUT /api/sources/[id]/ocr`: Lưu văn bản sau khi chỉnh sửa.
      - `POST /api/sources/[id]/create-library`: Tạo thư viện từ văn bản OCR.
  - Giao diện Neobrutalism Xem trước & Chỉnh sửa OCR:
    - `src/app/ocr/preview/[id]/page.tsx` (Server Component tải trước dữ liệu nguồn).
    - `src/components/ocr/ocr-preview-client.tsx` (Client Component):
      - Hiển thị thông tin tệp, trạng thái OCR (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`).
      - Tabs phân chia: "Soạn thảo văn bản", "Xem trước câu hỏi nhận diện", "Thông tin tệp".
      - Textarea chỉnh sửa văn bản với đầy đủ phím tắt và nút Lưu bản nháp.
      - Nút "Chạy lại OCR" với tùy chọn chọn ngôn ngữ (`vie`, `fra`, `vie+fra`).
      - Nút nổi bật "Tạo bài kiểm tra từ văn bản này": Mở modal nhập Tên thư viện & Chủ đề, tự động lưu câu hỏi và chuyển hướng sang màn hình quản lý thư viện câu hỏi (`/library/[id]`).
  - Cập nhật trang `/import` (`src/components/import/import-client.tsx`) dẫn trực tiếp đến `/ocr/preview/[id]`.
  - Cập nhật `compose.yaml` (dịch vụ `ocr-worker`) và `.env.example` với `OCR_WORKER_URL`.
  - Unit tests: `src/services/ocr.service.test.ts`.
- Không gồm: Màn hình làm bài thi trắc nghiệm (Bước 9).
- Nghiệm thu:
  - `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` pass;
  - Python tests pass (`pytest worker/tests`);
  - `docker compose --env-file .env.example config --quiet` pass;
  - PR mở vào `dev` với nhãn `agent:agy`.

## Trạng thái

- Agent hiện tại: agy
- Nhánh: feature/ocr-worker
- Đã xong:
  - Tích hợp model DeepDoc + VietOCR AI (`hoaivannguyen/deepdoc_vietocr`):
    - Text Detection bằng DBNet ONNX (`worker/models/det.onnx`) kết hợp tiền xử lý và hậu xử lý `DBPostProcess`.
    - Text Recognition bằng VietOCR (`vgg_seq2seq`) tối ưu chuyên biệt cho chữ viết và văn bản tiếng Việt.
    - Xử lý PDF đa trang qua `pdfplumber` với cơ chế bóc tách từng trang ở độ phân giải cao và gộp văn bản.
    - Cập nhật `docker/ocr.Dockerfile` tải weights tự động và cài đặt các phụ thuộc OpenCV / ONNX / Torch / VietOCR.
    - Cập nhật `worker/tests/test_worker.py` (5/5 tests passed).
  - Tạo `docker/ocr.Dockerfile` và cấu hình service `ocr-worker` trong `compose.yaml`.
  - Xây dựng `src/services/ocr.service.ts` với parser nhận diện câu hỏi trắc nghiệm, tích hợp gọi worker OCR (kèm fallback an toàn) và transaction tạo thư viện từ OCR.
  - Xây dựng API routes: `src/app/api/sources/[id]/ocr/route.ts` (POST, GET, PUT) và `src/app/api/sources/[id]/create-library/route.ts` (POST).
  - Xây dựng giao diện Neobrutalism xem trước và chỉnh sửa OCR tại `src/app/ocr/preview/[id]/page.tsx` và `src/components/ocr/ocr-preview-client.tsx`.
  - Unit tests: `src/services/ocr.service.test.ts` (56/56 vitest tests passed).
- Đang dở: Tiến hành tiếp tục Bước 9 (`feature/quiz-take`) theo chỉ thị của người dùng (làm liên tục các bước rồi PR sau).
- Test hiện tại:
  - `npm test`: PASS (56 passed across 10 test files).
- Quyết định đã chốt:
  - Parser trích xuất regex thông minh nhận diện linh hoạt các định dạng "Câu X:", "X.", các lựa chọn "A.", "(A)", "A)", và đáp án "Đáp án: A".
- Việc còn lại: Triển khai Bước 9, 10, 11, 12.
- Câu hỏi chưa giải quyết: Không có.

## Nhật ký bàn giao

- 2026-11-20 02:11 +07: agy khởi tạo nhánh `feature/ocr-worker` từ `dev`.
- 2026-11-20 02:14 +07: agy hoàn tất triển khai OCR worker, service, API và giao diện preview OCR. Tiếp tục thực hiện Bước 9.
