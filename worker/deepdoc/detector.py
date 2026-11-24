import os
from typing import List, Optional, Tuple
import cv2
import numpy as np
import onnxruntime as ort

from .operators import DetResizeForTest, KeepKeys, NormalizeImage, ToCHWImage
from .postprocess import DBPostProcess


class TextDetector:
    def __init__(self, model_path: Optional[str] = None):
        if not model_path:
            model_path = os.environ.get("OCR_DET_MODEL_PATH")
        if not model_path:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.abspath(
                os.path.join(base_dir, "../models/det.onnx")
            )

        if not os.path.exists(model_path):
            raise FileNotFoundError(
                f"Detection ONNX model not found at {model_path}"
            )

        options = ort.SessionOptions()
        options.enable_cpu_mem_arena = False
        options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        options.intra_op_num_threads = 2
        options.inter_op_num_threads = 2

        self.session = ort.InferenceSession(
            model_path,
            options=options,
            providers=["CPUExecutionProvider"],
        )
        self.input_name = self.session.get_inputs()[0].name

        limit_side_len = int(os.environ.get("OCR_DET_LIMIT_SIDE_LEN", "1280"))
        self.preprocess_ops = [
            DetResizeForTest(limit_side_len=limit_side_len, limit_type="max"),
            NormalizeImage(
                scale="1./255.",
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225],
            ),
            ToCHWImage(),
            KeepKeys(keep_keys=["image", "shape"]),
        ]
        self.postprocess_op = DBPostProcess(
            thresh=0.3,
            box_thresh=0.5,
            max_candidates=1000,
            unclip_ratio=1.5,
            score_mode="fast",
            box_type="quad",
        )

    def order_points_clockwise(self, pts: np.ndarray) -> np.ndarray:
        rect = np.zeros((4, 2), dtype="float32")
        s = pts.sum(axis=1)
        rect[0] = pts[np.argmin(s)]
        rect[2] = pts[np.argmax(s)]
        tmp = np.delete(pts, (np.argmin(s), np.argmax(s)), axis=0)
        diff = np.diff(np.array(tmp), axis=1)
        rect[1] = tmp[np.argmin(diff)]
        rect[3] = tmp[np.argmax(diff)]
        return rect

    def clip_det_res(
        self, points: np.ndarray, img_height: int, img_width: int
    ) -> np.ndarray:
        for pno in range(points.shape[0]):
            points[pno, 0] = int(min(max(points[pno, 0], 0), img_width - 1))
            points[pno, 1] = int(min(max(points[pno, 1], 0), img_height - 1))
        return points

    def filter_tag_det_res(
        self, dt_boxes: List[np.ndarray], image_shape: Tuple[int, ...]
    ) -> List[np.ndarray]:
        img_height, img_width = image_shape[0:2]
        dt_boxes_new = []
        for box in dt_boxes:
            if isinstance(box, list):
                box = np.array(box)
            box = self.order_points_clockwise(box)
            box = self.clip_det_res(box, img_height, img_width)
            rect_width = int(np.linalg.norm(box[0] - box[1]))
            rect_height = int(np.linalg.norm(box[0] - box[3]))
            if rect_width <= 3 or rect_height <= 3:
                continue
            dt_boxes_new.append(box)
        return dt_boxes_new

    def sorted_boxes(self, dt_boxes: List[np.ndarray]) -> List[np.ndarray]:
        """Sorts boxes top-to-bottom, left-to-right."""
        if not dt_boxes:
            return []
        sorted_list = sorted(dt_boxes, key=lambda x: (x[0][1], x[0][0]))
        boxes = list(sorted_list)
        for i in range(len(boxes) - 1):
            for j in range(i, -1, -1):
                if abs(boxes[j + 1][0][1] - boxes[j][0][1]) < 12 and (
                    boxes[j + 1][0][0] < boxes[j][0][0]
                ):
                    boxes[j], boxes[j + 1] = boxes[j + 1], boxes[j]
                else:
                    break
        return boxes

    @staticmethod
    def _ensure_bgr(img: np.ndarray) -> np.ndarray:
        if img.ndim == 2:
            return cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
        if img.shape[2] == 4:
            return cv2.cvtColor(img, cv2.COLOR_BGRA2BGR)
        return img

    def detect(self, img: np.ndarray) -> List[np.ndarray]:
        bgr = self._ensure_bgr(img)
        ori_im = bgr.copy()
        data = {"image": bgr}
        for op in self.preprocess_ops:
            data = op(data)

        transformed_img, shape_list = data
        transformed_img = np.expand_dims(transformed_img, axis=0).astype(
            np.float32
        )
        shape_list = np.expand_dims(shape_list, axis=0)

        outputs = self.session.run(None, {self.input_name: transformed_img})
        post_result = self.postprocess_op({"maps": outputs[0]}, shape_list)

        dt_boxes = post_result[0]["points"]
        dt_boxes = self.filter_tag_det_res(dt_boxes, ori_im.shape)
        return self.sorted_boxes(dt_boxes)
