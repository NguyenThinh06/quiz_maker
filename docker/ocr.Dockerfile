FROM python:3.12-slim-bookworm

ENV PYTHONUNBUFFERED=1 \
    DEBIAN_FRONTEND=noninteractive

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY worker/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download VietOCR vgg_seq2seq model weights into container models directory
RUN mkdir -p /app/worker/models && \
    curl -fsSL -o /app/worker/models/vgg_seq2seq.pth https://vocr.vn/data/vietocr/vgg_seq2seq.pth

COPY worker/ /app/worker/

EXPOSE 8000

CMD ["uvicorn", "worker.main:app", "--host", "0.0.0.0", "--port", "8000"]
