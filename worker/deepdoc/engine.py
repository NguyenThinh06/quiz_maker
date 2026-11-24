import io
import logging
import os
import threading
from typing import Any, Dict, List, Optional
import cv2
import numpy as np
from PIL import Image, ImageOps

try:
    import pdfplumber
except ImportError:
    pdfplumber = None

from .detector import TextDetector
from .recognizer import VietOCRRecognizer

logger = logging.getLogger("deepdoc_vietocr_engine")


class DeepDocVietOCREngine:
    _instance: Optional["DeepDocVietOCREngine"] = None
    _lock = threading.Lock()

    def __init__(
        self,
        det_model_path: Optional[str] = None,
        rec_weights_path: Optional[str] = None,
    ):
        logger.info("Initializing DeepDoc + VietOCR engine...")
        self.detector = TextDetector(det_model_path)
        self.recognizer = VietOCRRecognizer(rec_weights_path)
        logger.info("DeepDoc + VietOCR engine initialized successfully.")

    @classmethod
    def get_instance(cls) -> "DeepDocVietOCREngine":
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    @staticmethod
    def get_rotate_crop_image(
        img: np.ndarray, points: np.ndarray
    ) -> np.ndarray:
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
        matrix = cv2.getPerspectiveTransform(
            points.astype(np.float32), pts_std
        )
        dst_img = cv2.warpPerspective(
            img,
            matrix,
            (crop_width, crop_height),
            borderMode=cv2.BORDER_REPLICATE,
            flags=cv2.INTER_CUBIC,
        )
        dst_img_height, dst_img_width = dst_img.shape[0:2]
        if dst_img_height * 1.0 / dst_img_width >= 1.5:
            dst_img = np.rot90(dst_img)
        return dst_img

    @staticmethod
    def _decode_image_with_exif(image_bytes: bytes) -> np.ndarray:
        """Decodes image bytes into a BGR OpenCV array while honoring EXIF orientation."""
        try:
            with Image.open(io.BytesIO(image_bytes)) as pil_img:
                oriented = ImageOps.exif_transpose(pil_img)
                rgb = oriented.convert("RGB")
                return cv2.cvtColor(np.array(rgb), cv2.COLOR_RGB2BGR)
        except Exception:
            np_arr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            if img is None:
                raise ValueError(
                    "Failed to decode image bytes into OpenCV image"
                )
            return img

    def process_cv2_image(self, img: np.ndarray) -> List[Dict[str, Any]]:
        """Detects text boxes and recognizes each line with VietOCR."""
        boxes = self.detector.detect(img)
        results: List[Dict[str, Any]] = []
        for box in boxes:
            crop = self.get_rotate_crop_image(img, box)
            if crop.shape[0] < 3 or crop.shape[1] < 3:
                continue
            pil_crop = Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB))
            text = self.recognizer.predict(pil_crop).strip()
            if text:
                results.append({"text": text, "box": box.tolist()})
        return results

    def process_image(self, image_bytes: bytes) -> Dict[str, Any]:
        """Extracts Vietnamese text from image bytes (PNG, JPG, WebP)."""
        img = self._decode_image_with_exif(image_bytes)
        lines = self.process_cv2_image(img)
        full_text = "\n".join(line["text"] for line in lines)
        return {
            "raw_text": full_text,
            "page_count": 1,
            "pages": [{"page_number": 1, "text": full_text}],
            "lines": lines,
        }

    def process_pdf(
        self, pdf_bytes: bytes, dpi: int = 150, max_pages: Optional[int] = None
    ) -> Dict[str, Any]:
        """Extracts Vietnamese text page by page from PDF bytes."""
        if pdfplumber is None:
            raise RuntimeError(
                "pdfplumber is required to process PDF with DeepDoc"
            )

        page_limit = max_pages or int(os.environ.get("OCR_MAX_PDF_PAGES", "50"))
        pages: List[Dict[str, Any]] = []
        full_text_parts: List[str] = []

        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            total_pages = len(pdf.pages)
            if total_pages > page_limit:
                raise ValueError(
                    f"PDF exceeds maximum supported page count ({total_pages} > {page_limit})."
                )

            for idx, page in enumerate(pdf.pages):
                page_num = idx + 1
                page_text = ""

                try:
                    pil_page = page.to_image(resolution=dpi).original
                    cv2_img = cv2.cvtColor(
                        np.array(pil_page.convert("RGB")), cv2.COLOR_RGB2BGR
                    )
                    lines = self.process_cv2_image(cv2_img)
                    page_text = "\n".join(line["text"] for line in lines).strip()
                except Exception as exc:
                    logger.warning(
                        "DeepDoc OCR on PDF page %d failed: %s", page_num, exc
                    )

                if not page_text:
                    digital_text = (page.extract_text() or "").strip()
                    if digital_text:
                        page_text = digital_text

                pages.append({"page_number": page_num, "text": page_text})
                if page_text:
                    full_text_parts.append(page_text)

        return {
            "raw_text": "\n\n".join(full_text_parts),
            "page_count": len(pages),
            "pages": pages,
        }
