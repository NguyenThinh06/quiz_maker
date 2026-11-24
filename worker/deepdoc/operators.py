import cv2
import numpy as np
from PIL import Image


def _parse_scale(scale) -> float:
    if isinstance(scale, (int, float)):
        return float(scale)
    if isinstance(scale, str):
        cleaned = scale.strip()
        if cleaned in ("1./255.", "1/255", "1.0/255.0"):
            return 1.0 / 255.0
        if "/" in cleaned:
            num, den = cleaned.split("/", 1)
            return float(num) / float(den)
        return float(cleaned)
    raise ValueError(f"Unsupported scale value: {scale!r}")


class DetResizeForTest:
    def __init__(self, limit_side_len=960, limit_type="max", **kwargs):
        self.limit_side_len = limit_side_len
        self.limit_type = limit_type

    def __call__(self, data):
        img = data["image"]
        src_h, src_w = img.shape[:2]

        if self.limit_type == "max":
            if max(src_h, src_w) > self.limit_side_len:
                ratio = float(self.limit_side_len) / float(max(src_h, src_w))
            else:
                ratio = 1.0
        elif self.limit_type == "min":
            if min(src_h, src_w) < self.limit_side_len:
                ratio = float(self.limit_side_len) / float(min(src_h, src_w))
            else:
                ratio = 1.0
        else:
            ratio = float(self.limit_side_len) / float(max(src_h, src_w))

        resize_h = max(int(round(src_h * ratio / 32) * 32), 32)
        resize_w = max(int(round(src_w * ratio / 32) * 32), 32)

        img = cv2.resize(img, (resize_w, resize_h))
        ratio_h = resize_h / float(src_h)
        ratio_w = resize_w / float(src_w)

        data["image"] = img
        data["shape"] = [src_h, src_w, ratio_h, ratio_w]
        return data


class NormalizeImage:
    def __init__(self, scale="1./255.", mean=None, std=None, order="hwc", **kwargs):
        self.scale = _parse_scale(scale)
        self.mean = np.array(
            mean if mean is not None else [0.485, 0.456, 0.406], dtype="float32"
        )
        self.std = np.array(
            std if std is not None else [0.229, 0.224, 0.225], dtype="float32"
        )
        self.order = order

    def __call__(self, data):
        img = data["image"]
        if isinstance(img, Image.Image):
            img = np.array(img)
        data["image"] = (img.astype("float32") * self.scale - self.mean) / self.std
        return data


class ToCHWImage:
    def __init__(self, **kwargs):
        pass

    def __call__(self, data):
        img = data["image"]
        if isinstance(img, Image.Image):
            img = np.array(img)
        data["image"] = img.transpose((2, 0, 1))
        return data


class KeepKeys:
    def __init__(self, keep_keys, **kwargs):
        self.keep_keys = keep_keys

    def __call__(self, data):
        return [data[k] for k in self.keep_keys]
