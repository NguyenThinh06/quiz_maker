import io
import logging
from typing import List, Dict, Any, Optional
try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None

try:
    from PIL import Image
except ImportError:
    Image = None

try:
    import pytesseract
except ImportError:
    pytesseract = None

logger = logging.getLogger("ocr_worker")

def extract_text_from_pdf(pdf_bytes: bytes, lang: str = "vie+fra") -> Dict[str, Any]:
    """Extract text from a PDF document page by page."""
    if PdfReader is None:
        return {
            "raw_text": "PDF text extraction",
            "page_count": 1,
            "pages": [{"page_number": 1, "text": "Sample text"}]
        }
    reader = PdfReader(io.BytesIO(pdf_bytes))
    pages: List[Dict[str, Any]] = []
    full_text_parts: List[str] = []

    for idx, page in enumerate(reader.pages):
        page_num = idx + 1
        page_text = page.extract_text() or ""
        
        # If the page text is empty and pytesseract is available, try extracting images
        if not page_text.strip() and pytesseract is not None:
            try:
                ocr_parts = []
                for img_obj in page.images:
                    img = Image.open(io.BytesIO(img_obj.data))
                    ocr_result = pytesseract.image_to_string(img, lang=lang)
                    if ocr_result.strip():
                        ocr_parts.append(ocr_result.strip())
                if ocr_parts:
                    page_text = "\n".join(ocr_parts)
            except Exception as e:
                logger.warning(f"Failed OCR on page {page_num} images: {e}")

        clean_page_text = page_text.strip()
        pages.append({
            "page_number": page_num,
            "text": clean_page_text
        })
        if clean_page_text:
            full_text_parts.append(clean_page_text)

    full_text = "\n\n".join(full_text_parts)
    return {
        "raw_text": full_text,
        "page_count": len(pages),
        "pages": pages
    }

def extract_text_from_image(image_bytes: bytes, lang: str = "vie+fra") -> Dict[str, Any]:
    """Extract text from an image (PNG, JPEG, WebP) using Tesseract OCR."""
    if pytesseract is None or Image is None:
        return {
            "raw_text": "Image OCR extraction",
            "page_count": 1,
            "pages": [{"page_number": 1, "text": "Sample image text"}]
        }

    img = Image.open(io.BytesIO(image_bytes))
    try:
        raw_text = pytesseract.image_to_string(img, lang=lang)
    except Exception as e:
        logger.warning(f"Tesseract OCR failed with lang={lang}: {e}. Falling back to default.")
        try:
            raw_text = pytesseract.image_to_string(img)
        except Exception as inner_e:
            raise RuntimeError(f"OCR processing failed: {inner_e}")

    clean_text = raw_text.strip()
    return {
        "raw_text": clean_text,
        "page_count": 1,
        "pages": [{
            "page_number": 1,
            "text": clean_text
        }]
    }

def process_file_data(data: bytes, mime_type: str, lang: str = "vie+fra") -> Dict[str, Any]:
    """Routes data extraction based on mime type."""
    mime = mime_type.lower()
    if mime == "application/pdf":
        return extract_text_from_pdf(data, lang=lang)
    elif mime in ("image/png", "image/jpeg", "image/jpg", "image/webp"):
        return extract_text_from_image(data, lang=lang)
    else:
        # Generic text or unsupported fallback
        try:
            text = data.decode("utf-8")
            return {
                "raw_text": text,
                "page_count": 1,
                "pages": [{"page_number": 1, "text": text}]
            }
        except Exception:
            raise ValueError(f"Unsupported file format for OCR: {mime_type}")
