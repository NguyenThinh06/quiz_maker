---
title: QuizMaker OCR Worker
emoji: ⚡
colorFrom: yellow
colorTo: indigo
sdk: docker
app_port: 8000
pinned: false
---

# QuizMaker OCR Worker (DeepDoc + VietOCR)

Dịch vụ bóc tách văn bản tiếng Việt từ ảnh (PNG/JPG/WebP) và tài liệu PDF bằng **DeepDoc (DBNet ONNX)** + **VietOCR (`vgg_seq2seq`)**.

## 1. API Endpoints

- `GET /health`: Kiểm tra trạng thái worker (`{"status": "ok", "service": "ocr-worker", "engine": "deepdoc+vietocr"}`).
- `POST /ocr/process`: Nhận JSON (`file_bytes_base64` hoặc `file_key` trên Cloudflare R2/S3, `mime_type`, `language`).
- `POST /ocr/upload`: Nhận file upload trực tiếp (`multipart/form-data` hoặc binary body).

Nếu biến môi trường `OCR_WORKER_SECRET` được thiết lập, các endpoint `/ocr/*` yêu cầu header:

- `X-OCR-Secret: <secret>` hoặc `Authorization: Bearer <secret>`.

## 2. Chạy cục bộ (Local)

### Chạy bằng Python trực tiếp

```bash
pip install -r worker/requirements.txt
uvicorn worker.main:app --host 0.0.0.0 --port 8000
```

### Chạy bằng Docker Compose

```bash
docker compose up --build ocr-worker
```

## 3. Triển khai lên Hugging Face Spaces (Miễn phí 16GB RAM CPU)

1. Tạo một Space mới trên [Hugging Face Spaces](https://huggingface.co/spaces) với SDK = **Docker** (chọn template Blank).
2. Trên máy local hoặc qua Git của Space, đẩy thư mục `worker/` vào thư mục gốc Space và dùng nội dung file `docker/ocr.Dockerfile` làm `Dockerfile` ở gốc Space (lưu ý sửa 2 dòng `COPY worker/...` thành `COPY ...` nếu `worker/` nằm ở gốc Space, hoặc giữ nguyên cấu trúc repo gốc nếu push toàn repo).
3. Trong phần **Settings → Variables and secrets** của Space:
   - Thêm Secret `OCR_WORKER_SECRET` (chuỗi bí mật ngẫu nhiên) để bảo vệ API không bị gọi lạm dụng.
   - _(Tùy chọn)_ Thêm `CLOUDFLARE_R2_*` nếu muốn worker tự tải file từ bucket R2.
4. Sau khi Space build xong và hiển thị **Running**, copy URL của Space (dạng `https://<user>-<space-name>.hf.space`) điền vào biến `OCR_WORKER_URL` trong `.env` / Vercel của Quiz Maker.
