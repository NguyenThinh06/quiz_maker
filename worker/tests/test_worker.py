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
    # Either 400 or handled gracefully
    assert response.status_code in (200, 400)
