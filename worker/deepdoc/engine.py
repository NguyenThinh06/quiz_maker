import io
import os
import logging
from typing import List, Dict, Any, Optional
import cv2
import numpy as np
from PIL import Image

try:
    import pdfplumber
except ImportError:
    pdfplumber = None

from .detector import TextDetector
from .recognizer import VietOCRRecognizer

logger = logging.getLogger("deepdoc_vietocr_engine")

class DeepDocVietOCREngine:
    _instance: Optional["DeepDocVietOCREngine"] = None

    def __init__(self, det_model_path: Optional[str] = None, rec_weights_path: Optional[str] = None):
        logger.info("Initializing DeepDoc + VietOCR engine...")
        self.detector = TextDetector(det_model_path)
        self.recognizer = VietOCRRecognizer(rec_weights_path)
        logger.info("DeepDoc + VietOCR engine initialized successfully.")

    @classmethod
    def get_instance(cls) -> "DeepDocVietOCREngine":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    @staticmethod
    def get_rotate_crop_image(img: np.ndarray, points: np.ndarray) -> np.ndarray:
        """Perspective warp crop for arbitrary angled bounding boxes."""
        assert len(points) == 4, "shape of points must be 4*2"
        crop_width = int(
            max(
                np.linalg.norm(points[0] - points[1]),
                np.linalg.norm(points[2] - points[3]),
            )
        )
        crop_height = int(
            max(
                np.linalg.norm(points[0] - points[3]),
                np.linalg.norm(points[1] - points[2]),
            )
        )
        if crop_width <= 0 or crop_height <= 0:
            return np.zeros((10, 10, 3), dtype=np.uint8)

        pts_std = np.float32(
            [
                [0, 0],
                [crop_width, 0],
                [crop_width, crop_height],
                [0, crop_height],
            ]
        )
        M = cv2.getPerspectiveTransform(points.astype(np.float32), pts_std)
        dst_img = cv2.warpPerspective(
            img,
            M,
            (crop_width, crop_height),
            borderMode=cv2.BORDER_REPLICATE,
            flags=cv2.INTER_CUBIC,
        )
        dst_img_height, dst_img_width = dst_img.shape[0:2]
        if dst_img_height * 1.0 / dst_img_width >= 1.5:
            dst_img = np.rot90(dst_img)
        return dst_img

    def process_cv2_image(self, img: np.ndarray) -> List[Dict[str, Any]]:
        """Detects text boxes and recognizes each line with VietOCR."""
        boxes = self.detector.detect(img)
        results = []
        for box in boxes:
            crop = self.get_rotate_crop_image(img, box)
            if crop.shape[0] < 3 or crop.shape[1] < 3:
                continue
            # Convert BGR crop to RGB PIL Image
            pil_crop = Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB))
            text = self.recognizer.predict(pil_crop).strip()
            if text:
                results.append({"text": text, "box": box.tolist()})
        return results

    def process_image(self, image_bytes: bytes) -> Dict[str, Any]:
        """Extracts Vietnamese text from image bytes (PNG, JPG, WebP)."""
        np_arr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Failed to decode image bytes into OpenCV image")

        lines = self.process_cv2_image(img)
        full_text = "\n".join([line["text"] for line in lines])
        return {
            "raw_text": full_text,
            "page_count": 1,
            "pages": [{"page_number": 1, "text": full_text}],
            "lines": lines,
        }

    def process_pdf(self, pdf_bytes: bytes, dpi: int = 150) -> Dict[str, Any]:
        """Extracts Vietnamese text page by page from PDF bytes."""
        if pdfplumber is None:
            raise RuntimeError("pdfplumber is required to process PDF with DeepDoc")

        pages: List[Dict[str, Any]] = []
        full_text_parts: List[str] = []

        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for idx, page in enumerate(pdf.pages):
                page_num = idx + 1
                page_text = ""
                try:
                    # Convert PDF page to high-res image
                    pil_page = page.to_image(resolution=dpi).annotated
                    cv2_img = cv2.cvtColor(np.array(pil_page), cv2.COLOR_RGB2BGR)
                    lines = self.process_cv2_image(cv2_img)
                    page_text = "\n".join([l["text"] for l in lines]).strip()
                except Exception as e:
                    logger.warning(f"DeepDoc OCR on PDF page {page_num} failed: {e}")

                # If OCR produced empty text, fallback to digital text embedded in PDF
                if not page_text:
                    digital_text = (page.extract_text() or "").strip()
                    if digital_text:
                        page_text = digital_text

                pages.append({"page_number": page_num, "text": page_text})
                if page_text:
                    full_text_parts.append(page_text)

        full_text = "\n\n".join(full_text_parts)
        return {
            "raw_text": full_text,
            "page_count": len(pages),
            "pages": pages,
        }
