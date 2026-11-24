import base64
import io
import os
import tempfile
import cv2
import numpy as np
import pytest
from PIL import Image, ImageDraw, ImageFont
from fastapi.testclient import TestClient

from worker.deepdoc.detector import TextDetector
from worker.deepdoc.engine import DeepDocVietOCREngine
from worker.deepdoc.operators import NormalizeImage
from worker.deepdoc.postprocess import DBPostProcess
from worker.main import app

client = TestClient(app)


def _has_local_vietocr_weights() -> bool:
    local_weights = os.path.abspath(
        os.path.join(
            os.path.dirname(__file__), "../models/vgg_seq2seq.pth"
        )
    )
    temp_weights = os.path.join(tempfile.gettempdir(), "vgg_seq2seq.pth")
    return os.path.exists(local_weights) or os.path.exists(temp_weights)


def _create_sample_image_bytes(
    lines=None, width=900, height=240, font_size=32
) -> bytes:
    if lines is None:
        lines = [
            "Cau 1: Thu do cua Viet Nam la gi?",
            "A. Ha Noi   B. Da Nang   C. Hue",
        ]
    img = Image.new("RGB", (width, height), "white")
    draw = ImageDraw.Draw(img)
    font = None
    for font_path in (
        "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if os.path.exists(font_path):
            font = ImageFont.truetype(font_path, font_size)
            break
    y = 30
    for line in lines:
        if font is not None:
            draw.text((30, y), line, fill="black", font=font)
        else:
            cv_arr = np.array(img)
            cv2.putText(
                cv_arr,
                line,
                (30, y + 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.9,
                (0, 0, 0),
                2,
            )
            img = Image.fromarray(cv_arr)
            draw = ImageDraw.Draw(img)
        y += 65
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "ocr-worker",
        "engine": "deepdoc+vietocr",
    }


def test_worker_secret_auth(monkeypatch):
    monkeypatch.setenv("OCR_WORKER_SECRET", "super-secret-token")

    assert client.get("/health").status_code == 200

    sample_b64 = base64.b64encode("Câu 1: Test".encode("utf-8")).decode("utf-8")
    assert (
        client.post(
            "/ocr/process",
            json={"file_bytes_base64": sample_b64, "mime_type": "text/plain"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/ocr/process",
            headers={"X-OCR-Secret": "wrong"},
            json={"file_bytes_base64": sample_b64, "mime_type": "text/plain"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/ocr/process",
            headers={"X-OCR-Secret": "super-secret-token"},
            json={"file_bytes_base64": sample_b64, "mime_type": "text/plain"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            "/ocr/process",
            headers={"Authorization": "Bearer super-secret-token"},
            json={"file_bytes_base64": sample_b64, "mime_type": "text/plain"},
        ).status_code
        == 200
    )


def test_process_ocr_missing_payload():
    response = client.post("/ocr/process", json={"mime_type": "application/pdf"})
    assert response.status_code == 400


def test_process_ocr_invalid_base64():
    response = client.post(
        "/ocr/process",
        json={
            "file_bytes_base64": "not!valid!base64!!!",
            "mime_type": "text/plain",
        },
    )
    assert response.status_code == 400


def test_process_ocr_unsupported_mime():
    b64 = base64.b64encode(b"binary").decode("utf-8")
    response = client.post(
        "/ocr/process",
        json={
            "file_bytes_base64": b64,
            "mime_type": "application/octet-stream",
        },
    )
    assert response.status_code == 400


def test_process_ocr_plain_text():
    sample = "Câu 1: Thủ đô của Việt Nam là gì?\nA. Hà Nội\nB. TP. Hồ Chí Minh"
    b64 = base64.b64encode(sample.encode("utf-8")).decode("utf-8")
    response = client.post(
        "/ocr/process",
        json={"file_bytes_base64": b64, "mime_type": "text/plain"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert data["page_count"] == 1
    assert "Hà Nội" in data["raw_text"]


def test_upload_raw_plain_text():
    sample = "Câu 2: 2 + 2 bằng mấy?\nA. 3\nB. 4".encode("utf-8")
    response = client.post(
        "/ocr/upload",
        content=sample,
        headers={"Content-Type": "text/plain"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert "B. 4" in data["raw_text"]


def test_normalize_image_safe_scale():
    norm = NormalizeImage(scale="1./255.")
    assert abs(norm.scale - (1.0 / 255.0)) < 1e-8
    dummy = np.full((8, 8, 3), 255, dtype=np.uint8)
    out = norm({"image": dummy})
    assert out["image"].dtype == np.float32


def test_db_postprocess_unclip_safe():
    post = DBPostProcess()
    box = np.array([[10, 10], [50, 10], [50, 30], [10, 30]])
    expanded = post.unclip(box, 1.5)
    assert expanded.ndim == 2
    assert expanded.shape[1] == 2


def test_text_detector_onnx_detects_synthetic_text():
    detector = TextDetector()
    img = np.full((120, 400, 3), 255, dtype=np.uint8)
    cv2.putText(
        img,
        "Cau 1: Quiz Maker",
        (20, 70),
        cv2.FONT_HERSHEY_SIMPLEX,
        1.0,
        (0, 0, 0),
        2,
    )
    boxes = detector.detect(img)
    assert len(boxes) >= 1


def test_process_ocr_image_and_pdf_with_mocked_recognizer(monkeypatch):
    class StubRecognizer:
        def predict(self, _pil_img):
            return "Câu 1: Hà Nội"

    class StubEngine:
        detector = TextDetector()
        recognizer = StubRecognizer()

        def process_cv2_image(self, img):
            boxes = self.detector.detect(img)
            return [{"text": "Câu 1: Hà Nội", "box": b.tolist()} for b in boxes]

        def process_image(self, image_bytes):
            return DeepDocVietOCREngine.process_image(self, image_bytes)

        def process_pdf(self, pdf_bytes, dpi=150, max_pages=None):
            return DeepDocVietOCREngine.process_pdf(
                self, pdf_bytes, dpi=dpi, max_pages=max_pages
            )

        _decode_image_with_exif = staticmethod(
            DeepDocVietOCREngine._decode_image_with_exif
        )

    stub = StubEngine()
    monkeypatch.setattr(DeepDocVietOCREngine, "get_instance", classmethod(lambda cls: stub))

    png_bytes = _create_sample_image_bytes()
    res_img = client.post(
        "/ocr/process",
        json={
            "file_bytes_base64": base64.b64encode(png_bytes).decode("utf-8"),
            "mime_type": "image/png",
        },
    )
    assert res_img.status_code == 200
    assert res_img.json()["status"] == "COMPLETED"
    assert "Hà Nội" in res_img.json()["raw_text"]

    # Also test PDF pipeline (pdfplumber + pypdfium2 + DeepDoc)
    pil_img = Image.open(io.BytesIO(png_bytes))
    pdf_buf = io.BytesIO()
    pil_img.save(pdf_buf, format="PDF", resolution=150.0)
    res_pdf = client.post(
        "/ocr/process",
        json={
            "file_bytes_base64": base64.b64encode(pdf_buf.getvalue()).decode("utf-8"),
            "mime_type": "application/pdf",
        },
    )
    assert res_pdf.status_code == 200
    assert res_pdf.json()["status"] == "COMPLETED"
    assert res_pdf.json()["page_count"] == 1
    assert "Hà Nội" in res_pdf.json()["raw_text"]


@pytest.mark.skipif(
    not _has_local_vietocr_weights(),
    reason="VietOCR weights not cached locally",
)
def test_process_ocr_vietnamese_image_and_pdf_real_model():
    png_bytes = _create_sample_image_bytes(
        lines=[
            "Câu 1: Thủ đô nước Việt Nam là gì?",
            "A. Hà Nội",
            "B. Đà Nẵng",
        ],
        width=900,
        height=260,
        font_size=34,
    )
    res_img = client.post(
        "/ocr/process",
        json={
            "file_bytes_base64": base64.b64encode(png_bytes).decode("utf-8"),
            "mime_type": "image/png",
            "language": "vie",
        },
    )
    assert res_img.status_code == 200
    img_data = res_img.json()
    assert img_data["status"] == "COMPLETED"
    assert "Việt Nam" in img_data["raw_text"]
    assert "Hà Nội" in img_data["raw_text"]

    pil_img = Image.open(io.BytesIO(png_bytes))
    pdf_buf = io.BytesIO()
    pil_img.save(pdf_buf, format="PDF", resolution=150.0)
    res_pdf = client.post(
        "/ocr/process",
        json={
            "file_bytes_base64": base64.b64encode(pdf_buf.getvalue()).decode("utf-8"),
            "mime_type": "application/pdf",
            "language": "vie",
        },
    )
    assert res_pdf.status_code == 200
    pdf_data = res_pdf.json()
    assert pdf_data["status"] == "COMPLETED"
    assert pdf_data["page_count"] == 1
    assert "Việt Nam" in pdf_data["raw_text"]
    assert "Hà Nội" in pdf_data["raw_text"]
