import os
import io
import base64
import logging
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException, Request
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

app = FastAPI(title="QuizMaker OCR Worker", version="0.1.0")

class ProcessRequest(BaseModel):
    file_key: Optional[str] = None
    file_bytes_base64: Optional[str] = None
    mime_type: str
    language: Optional[str] = "vie+fra"

class PageDetail(BaseModel):
    page_number: int
    text: str

class ProcessResponse(BaseModel):
    status: str
    raw_text: str
    page_count: int
    pages: List[PageDetail]
    error: Optional[str] = None

def get_s3_client():
    if boto3 is None:
        raise RuntimeError("boto3 is not installed")
    endpoint = os.environ.get("S3_ENDPOINT", "http://localhost:9000")
    region = os.environ.get("S3_REGION", "us-east-1")
    access_key = os.environ.get("S3_ACCESS_KEY_ID", "localminio")
    secret_key = os.environ.get("S3_SECRET_ACCESS_KEY", "local-minio-example")
    
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        region_name=region,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        config=Config(s3={"addressing_style": "path"})
    )

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ocr-worker"}

@app.post("/ocr/process", response_model=ProcessResponse)
async def process_ocr(payload: ProcessRequest):
    data: Optional[bytes] = None
    
    if payload.file_bytes_base64:
        try:
            data = base64.b64decode(payload.file_bytes_base64)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid base64 payload: {e}")
    elif payload.file_key:
        try:
            s3 = get_s3_client()
            bucket = os.environ.get("S3_BUCKET", "quizmaker")
            response = s3.get_object(Bucket=bucket, Key=payload.file_key)
            data = response["Body"].read()
        except Exception as e:
            logger.error(f"Failed to fetch {payload.file_key} from S3: {e}")
            raise HTTPException(status_code=404, detail=f"Could not retrieve file from storage: {e}")
    else:
        raise HTTPException(status_code=400, detail="Either file_key or file_bytes_base64 must be provided.")

    try:
        lang = payload.language or "vie+fra"
        result = process_file_data(data, payload.mime_type, lang=lang)
        return ProcessResponse(
            status="COMPLETED",
            raw_text=result["raw_text"],
            page_count=result["page_count"],
            pages=result["pages"]
        )
    except Exception as e:
        logger.exception("OCR processing error")
        return ProcessResponse(
            status="FAILED",
            raw_text="",
            page_count=0,
            pages=[],
            error=str(e)
        )

@app.post("/ocr/upload", response_model=ProcessResponse)
async def upload_and_process(request: Request):
    try:
        content = await request.body()
        mime_type = request.headers.get("content-type", "application/octet-stream").split(";")[0]
        result = process_file_data(content, mime_type)
        return ProcessResponse(
            status="COMPLETED",
            raw_text=result["raw_text"],
            page_count=result["page_count"],
            pages=result["pages"]
        )
    except Exception as e:
        logger.exception("OCR upload processing error")
        return ProcessResponse(
            status="FAILED",
            raw_text="",
            page_count=0,
            pages=[],
            error=str(e)
        )
