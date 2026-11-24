import logging
import os
from typing import List, Optional
from PIL import Image

# Ensure Pillow >=10 compatibility for older VietOCR translate calls
if not hasattr(Image, "ANTIALIAS"):
    resampling = getattr(Image, "Resampling", Image)
    Image.ANTIALIAS = getattr(Image, "LANCZOS", resampling.LANCZOS)

from vietocr.tool.config import Cfg
from vietocr.tool.predictor import Predictor

logger = logging.getLogger("vietocr_recognizer")


class VietOCRRecognizer:
    def __init__(
        self,
        weight_path: Optional[str] = None,
        config_name: Optional[str] = None,
    ):
        cfg_name = config_name or os.environ.get(
            "VIETOCR_CONFIG_NAME", "vgg_seq2seq"
        )
        config = Cfg.load_config_from_name(cfg_name)

        if not weight_path:
            weight_path = os.environ.get("OCR_REC_WEIGHTS_PATH")
        if not weight_path:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            candidate = os.path.abspath(
                os.path.join(base_dir, f"../models/{cfg_name}.pth")
            )
            if os.path.exists(candidate):
                weight_path = candidate

        if weight_path and os.path.exists(weight_path):
            config["weights"] = weight_path
            logger.info("Loaded local VietOCR weights from: %s", weight_path)
        else:
            logger.info(
                "Local weights not found; using VietOCR configured weights URI: %s",
                config.get("weights"),
            )

        config["cnn"]["pretrained"] = False
        config["device"] = os.environ.get("OCR_DEVICE", "cpu")
        self.predictor = Predictor(config)

    def predict(self, pil_image: Image.Image) -> str:
        try:
            return self.predictor.predict(pil_image) or ""
        except Exception as exc:
            logger.warning("VietOCR line prediction error: %s", exc)
            return ""

    def predict_batch(self, pil_images: List[Image.Image]) -> List[str]:
        return [self.predict(img) for img in pil_images]
