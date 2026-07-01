import supervision as sv

from config import (
    CLS_PERSON,
    PERSON_CONF_MIN,
    TRACK_ACTIVATION_THRESHOLD,
    LOST_TRACK_BUFFER,
    MINIMUM_MATCHING_THRESHOLD,
    TRACKER_FPS,
)


class PPETracker:
    def __init__(self):
        self._tracker = sv.ByteTrack(
            track_activation_threshold=TRACK_ACTIVATION_THRESHOLD,
            lost_track_buffer=LOST_TRACK_BUFFER,
            minimum_matching_threshold=MINIMUM_MATCHING_THRESHOLD,
            frame_rate=TRACKER_FPS,
        )

    def update(self, detections: sv.Detections) -> sv.Detections:
        """Return only person detections with stable tracker_id assigned.

        Two-stage confidence filter:
          1. Only consider class=Person boxes.
          2. Discard persons below PERSON_CONF_MIN so ghost tracks are never
             created — this is independent of the global CONF_THRESHOLD which
             is kept low to avoid missing helmet/vest detections.
        """
        person_mask = detections.class_id == CLS_PERSON
        persons = detections[person_mask]

        # Drop low-confidence person blobs before ByteTrack sees them
        if persons.confidence is not None and len(persons) > 0:
            high_conf = persons.confidence >= PERSON_CONF_MIN
            persons = persons[high_conf]

        return self._tracker.update_with_detections(persons)

    def reset(self):
        self._tracker.reset()
