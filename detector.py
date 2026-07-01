import supervision as sv
from ultralytics import YOLO

from config import MODEL_PATH, CONF_THRESHOLD, IOU_THRESHOLD


class PPEDetector:
    def __init__(self):
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Model not found: {MODEL_PATH}")
        print(f"Loading model  : {MODEL_PATH}")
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
        )[0]
        return sv.Detections.from_ultralytics(results)
