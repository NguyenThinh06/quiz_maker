import base64
import binascii
import hmac
import logging
import os
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

try:
    import boto3
    from botocore.client import Config
except ImportError:
    boto3 = None
    Config = None

try:
    from worker.ocr import process_file_data
except ImportError:
    from ocr import process_file_data

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ocr_api")

MAX_FILE_BYTES = int(os.environ.get("OCR_MAX_FILE_BYTES", str(25 * 1024 * 1024)))

app = FastAPI(title="QuizMaker OCR Worker", version="0.2.0")


class ProcessRequest(BaseModel):
    file_key: Optional[str] = None
    file_bytes_base64: Optional[str] = None
    mime_type: str
    language: Optional[str] = "vie"


class PageDetail(BaseModel):
    page_number: int
    text: str


class ProcessResponse(BaseModel):
    status: str
    raw_text: str
    page_count: int
    pages: List[PageDetail]
    error: Optional[str] = None


def verify_worker_secret(request: Request) -> None:
    expected = (os.environ.get("OCR_WORKER_SECRET") or "").strip()
    if not expected:
        return

    header_secret = (request.headers.get("x-ocr-secret") or "").strip()
    auth_header = (request.headers.get("authorization") or "").strip()
    bearer_secret = (
        auth_header[7:].strip()
        if auth_header.lower().startswith("bearer ")
        else ""
    )

    provided = header_secret or bearer_secret
    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(status_code=401, detail="Unauthorized OCR request.")


def get_storage_client_and_bucket():
    if boto3 is None or Config is None:
        raise RuntimeError("boto3 is not installed")

    r2_account = os.environ.get("CLOUDFLARE_R2_ACCOUNT_ID")
    if r2_account:
        endpoint = f"https://{r2_account}.r2.cloudflarestorage.com"
        region = "auto"
        access_key = os.environ.get("CLOUDFLARE_R2_ACCESS_KEY_ID", "")
        secret_key = os.environ.get("CLOUDFLARE_R2_SECRET_ACCESS_KEY", "")
        bucket = os.environ.get("CLOUDFLARE_R2_BUCKET_NAME", "")
        addressing_style = "auto"
    else:
        endpoint = os.environ.get("S3_ENDPOINT", "http://localhost:9000")
        region = os.environ.get("S3_REGION", "us-east-1")
        access_key = os.environ.get("S3_ACCESS_KEY_ID", "")
        secret_key = os.environ.get("S3_SECRET_ACCESS_KEY", "")
        bucket = os.environ.get("S3_BUCKET", "quizmaker")
        addressing_style = "path"

    if not access_key or not secret_key or not bucket:
        raise RuntimeError(
            "Object storage credentials or bucket name are not configured."
        )

    client = boto3.client(
        "s3",
        endpoint_url=endpoint,
        region_name=region,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        config=Config(s3={"addressing_style": addressing_style}),
    )
    return client, bucket


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "ocr-worker",
        "engine": "deepdoc+vietocr",
    }


@app.post(
    "/ocr/process",
    response_model=ProcessResponse,
    dependencies=[Depends(verify_worker_secret)],
)
def process_ocr(payload: ProcessRequest):
    data: Optional[bytes] = None

    if payload.file_bytes_base64:
        try:
            data = base64.b64decode(payload.file_bytes_base64, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise HTTPException(
                status_code=400, detail=f"Invalid base64 payload: {exc}"
            )
    elif payload.file_key:
        try:
            client, bucket = get_storage_client_and_bucket()
            response = client.get_object(Bucket=bucket, Key=payload.file_key)
            data = response["Body"].read()
        except HTTPException:
            raise
        except Exception as exc:
            logger.error("Failed to fetch %s from storage: %s", payload.file_key, exc)
            raise HTTPException(
                status_code=404,
                detail="Could not retrieve file from storage.",
            )
    else:
        raise HTTPException(
            status_code=400,
            detail="Either file_key or file_bytes_base64 must be provided.",
        )

    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size ({MAX_FILE_BYTES} bytes).",
        )

    try:
        lang = payload.language or "vie"
        result = process_file_data(data, payload.mime_type, lang=lang)
        return ProcessResponse(
            status="COMPLETED",
            raw_text=result["raw_text"],
            page_count=result["page_count"],
            pages=result["pages"],
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.exception("OCR processing error")
        return ProcessResponse(
            status="FAILED",
            raw_text="",
            page_count=0,
            pages=[],
            error=str(exc),
        )


@app.post(
    "/ocr/upload",
    response_model=ProcessResponse,
    dependencies=[Depends(verify_worker_secret)],
)
async def upload_and_process(request: Request):
    content_type = (request.headers.get("content-type") or "").lower()

    if "multipart/form-data" in content_type:
        try:
            form = await request.form()
        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to parse multipart form upload: {exc}",
            )
        uploaded = form.get("file")
        if uploaded is None or not hasattr(uploaded, "read"):
            raise HTTPException(
                status_code=400,
                detail="Missing 'file' field in multipart upload.",
            )
        content = await uploaded.read()
        mime_type = (
            getattr(uploaded, "content_type", None)
            or "application/octet-stream"
        )
        lang_field = form.get("language")
        lang = str(lang_field) if lang_field else "vie"
    else:
        content = await request.body()
        mime_type = (
            content_type.split(";")[0].strip() or "application/octet-stream"
        )
        lang = request.query_params.get("language", "vie")

    if not content:
        raise HTTPException(status_code=400, detail="Empty upload payload.")
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size ({MAX_FILE_BYTES} bytes).",
        )

    try:
        result = await run_in_threadpool(
            process_file_data, content, mime_type, lang
        )
        return ProcessResponse(
            status="COMPLETED",
            raw_text=result["raw_text"],
            page_count=result["page_count"],
            pages=result["pages"],
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.exception("OCR upload processing error")
        return ProcessResponse(
            status="FAILED",
            raw_text="",
            page_count=0,
            pages=[],
            error=str(exc),
        )
