import os
import logging
from typing import Optional, List
from PIL import Image

# Ensure Pillow 10/11/12 compatibility for older VietOCR translate code
if not hasattr(Image, "ANTIALIAS"):
    Image.ANTIALIAS = getattr(Image, "LANCZOS", getattr(Image, "Resampling", Image).LANCZOS)

from vietocr.tool.config import Cfg
from vietocr.tool.predictor import Predictor

logger = logging.getLogger("vietocr_recognizer")

class VietOCRRecognizer:
    def __init__(self, weight_path: Optional[str] = None):
        config = Cfg.load_config_from_name("vgg_seq2seq")

        if not weight_path:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            candidate = os.path.abspath(os.path.join(base_dir, "../models/vgg_seq2seq.pth"))
            if os.path.exists(candidate):
                weight_path = candidate

        if weight_path and os.path.exists(weight_path):
            config["weights"] = weight_path
            logger.info(f"Loaded local VietOCR weights from: {weight_path}")
        else:
            logger.info("Using default / cached VietOCR weights URL.")

        config["cnn"]["pretrained"] = False
        config["device"] = "cpu"
        self.predictor = Predictor(config)

    def predict(self, pil_image: Image.Image) -> str:
        try:
            return self.predictor.predict(pil_image) or ""
        except Exception as e:
            logger.warning(f"VietOCR line prediction error: {e}")
            return ""

    def predict_batch(self, pil_images: List[Image.Image]) -> List[str]:
        results = []
        for img in pil_images:
            results.append(self.predict(img))
        return results
