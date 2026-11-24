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

## 3. Triển khai lên Google Cloud Run (Khuyên dùng - Always Free)

Mở [Google Cloud Shell](https://console.cloud.google.com/?cloudshell=true), clone repo và chạy lệnh sau (chỉ định `us-central1` để hưởng hạn mức Always Free):

```bash
cp docker/ocr.Dockerfile Dockerfile && \
gcloud run deploy quizmaker-ocr \
  --source . \
  --region us-central1 \
  --platform managed \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --min-instances 0 \
  --max-instances 3 \
  --allow-unauthenticated \
  --set-env-vars "OCR_WORKER_SECRET=thay-bang-chuoi-bi-mat-cua-ban" && \
rm -f Dockerfile
```

Sau khi deploy xong, copy `Service URL` (dạng `https://quizmaker-ocr-xxxx.a.run.app`) vào biến `OCR_WORKER_URL` trong `.env` và trên Vercel (kèm `OCR_WORKER_SECRET` tương ứng).
