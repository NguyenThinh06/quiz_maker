import base64
import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from worker.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "ocr-worker"}

def test_process_ocr_missing_payload():
    response = client.post("/ocr/process", json={"mime_type": "application/pdf"})
    assert response.status_code == 400

def test_process_ocr_invalid_base64():
    response = client.post("/ocr/process", json={
        "file_bytes_base64": "invalid_base64_content",
        "mime_type": "text/plain"
    })
    assert response.status_code in (200, 400)

def test_process_ocr_plain_text():
    sample = "Câu 1: Thủ đô của Việt Nam là gì?\nA. Hà Nội\nB. TP. Hồ Chí Minh"
    b64 = base64.b64encode(sample.encode("utf-8")).decode("utf-8")
    response = client.post("/ocr/process", json={
        "file_bytes_base64": b64,
        "mime_type": "text/plain"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert "Hà Nội" in data["raw_text"]

def test_process_ocr_image_deepdoc_vietocr():
    # Generate test image with text
    img = np.full((120, 400, 3), 255, dtype=np.uint8)
    cv2.putText(img, "Quiz Maker", (20, 60), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 0), 2)
    _, buf = cv2.imencode(".png", img)
    b64 = base64.b64encode(buf.tobytes()).decode("utf-8")

    response = client.post("/ocr/process", json={
        "file_bytes_base64": b64,
        "mime_type": "image/png",
        "language": "vie"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert data["page_count"] == 1
    assert len(data["raw_text"]) > 0
