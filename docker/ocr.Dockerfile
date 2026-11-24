FROM python:3.12-slim-bookworm

ENV PYTHONUNBUFFERED=1 \
    DEBIAN_FRONTEND=noninteractive \
    PORT=8000

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY worker/requirements.txt /app/requirements.txt

# Install CPU-only PyTorch wheels first (~600MB total instead of ~2.5GB CUDA build)
# so Google Cloud Run image pulls and cold starts remain fast.
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch torchvision && \
    pip install --no-cache-dir -r /app/requirements.txt

# Pre-download VietOCR vgg_seq2seq model weights into container models directory
RUN mkdir -p /app/worker/models && \
    curl -fsSL -o /app/worker/models/vgg_seq2seq.pth https://vocr.vn/data/vietocr/vgg_seq2seq.pth

COPY worker/ /app/worker/
RUN chmod -R a+rX /app

EXPOSE 8000 7860

CMD ["sh", "-c", "uvicorn worker.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
