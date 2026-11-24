import io
import logging
import os
from typing import Any, Dict, List

try:
    import pdfplumber
except ImportError:
    pdfplumber = None

try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None

try:
    from worker.deepdoc import DeepDocVietOCREngine
except ImportError:
    from deepdoc import DeepDocVietOCREngine

logger = logging.getLogger("ocr_worker")

SUPPORTED_IMAGE_MIMES = {
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
}


def extract_text_from_image(
    image_bytes: bytes, lang: str = "vie"
) -> Dict[str, Any]:
    """Extracts text from an image (PNG, JPEG, WebP) using DeepDoc + VietOCR."""
    if not image_bytes:
        raise ValueError("Empty image payload.")

    engine = DeepDocVietOCREngine.get_instance()
    return engine.process_image(image_bytes)


def _extract_digital_pdf_text(pdf_bytes: bytes) -> Dict[str, Any]:
    """Fallback extractor for digital PDFs with embedded Unicode text."""
    pages: List[Dict[str, Any]] = []
    full_text_parts: List[str] = []

    if pdfplumber is not None:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for idx, page in enumerate(pdf.pages):
                page_text = (page.extract_text() or "").strip()
                pages.append({"page_number": idx + 1, "text": page_text})
                if page_text:
                    full_text_parts.append(page_text)
        return {
            "raw_text": "\n\n".join(full_text_parts),
            "page_count": len(pages),
            "pages": pages,
        }

    if PdfReader is not None:
        reader = PdfReader(io.BytesIO(pdf_bytes))
        for idx, page in enumerate(reader.pages):
            page_text = (page.extract_text() or "").strip()
            pages.append({"page_number": idx + 1, "text": page_text})
            if page_text:
                full_text_parts.append(page_text)
        return {
            "raw_text": "\n\n".join(full_text_parts),
            "page_count": len(pages),
            "pages": pages,
        }

    raise RuntimeError("No PDF extraction library (pdfplumber/pypdf) available.")


def extract_text_from_pdf(pdf_bytes: bytes, lang: str = "vie") -> Dict[str, Any]:
    """Extracts text from a PDF document page by page using DeepDoc + VietOCR."""
    if not pdf_bytes:
        raise ValueError("Empty PDF payload.")

    dpi = int(os.environ.get("OCR_PDF_DPI", "180"))
    try:
        engine = DeepDocVietOCREngine.get_instance()
        result = engine.process_pdf(pdf_bytes, dpi=dpi)
        if result.get("raw_text", "").strip():
            return result
    except ValueError:
        raise
    except Exception as exc:
        logger.warning(
            "DeepDoc + VietOCR failed on PDF, attempting digital text fallback: %s",
            exc,
        )

    return _extract_digital_pdf_text(pdf_bytes)


def process_file_data(
    data: bytes, mime_type: str, lang: str = "vie"
) -> Dict[str, Any]:
    """Routes document extraction based on MIME type using DeepDoc + VietOCR."""
    if not data:
        raise ValueError("Empty file payload.")

    mime = (mime_type or "").strip().lower()
    if mime == "application/pdf":
        return extract_text_from_pdf(data, lang=lang)
    if mime in SUPPORTED_IMAGE_MIMES:
        return extract_text_from_image(data, lang=lang)
    if mime.startswith("text/") or mime == "application/json":
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise ValueError(f"Invalid UTF-8 text payload: {exc}") from exc
        return {
            "raw_text": text,
            "page_count": 1,
            "pages": [{"page_number": 1, "text": text}],
        }

    raise ValueError(f"Unsupported file format for OCR: {mime_type}")
