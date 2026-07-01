import torch
import supervision as sv
from ultralytics import YOLO

from config import MODEL_PATH, CONF_THRESHOLD, IOU_THRESHOLD


class PPEDetector:
    def __init__(self):
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Model not found: {MODEL_PATH}")
        self._device = 0 if torch.cuda.is_available() else "cpu"
        device_label = f"CUDA (GPU {self._device})" if isinstance(self._device, int) else "CPU"
        print(f"Loading model  : {MODEL_PATH}")
        print(f"Device         : {device_label}")
        self.model = YOLO(str(MODEL_PATH))
        print(f"Model classes  : {self.model.names}")

    @property
    def class_names(self) -> dict:
        return self.model.names

    def detect(self, frame) -> sv.Detections:
        results = self.model(
            frame,
            conf=CONF_THRESHOLD,
            iou=IOU_THRESHOLD,
            verbose=False,
            device=self._device,
        )[0]
        return sv.Detections.from_ultralytics(results)
