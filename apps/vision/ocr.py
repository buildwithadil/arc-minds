import io
import logging
import os
from typing import Any

logger = logging.getLogger(__name__)

OCR_ENGINE = os.getenv("OCR_ENGINE", "tesseract").lower()

_paddle_ocr = None
_tesseract_available = False


def _get_paddle_ocr():
    global _paddle_ocr
    if _paddle_ocr is None:
        from paddleocr import PaddleOCR
        _paddle_ocr = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
    return _paddle_ocr


def _check_tesseract():
    global _tesseract_available
    try:
        import pytesseract
        pytesseract.get_tesseract_version()
        _tesseract_available = True
    except Exception:  # noqa: BLE001
        _tesseract_available = False


_check_tesseract()


def extract_regions(image_bytes: bytes) -> list[dict[str, Any]]:
    """
    Run OCR on the image bytes. Returns a list of regions, each with:
      - text: str
      - boundingBox: { x, y, w, h }
      - confidence: float (0–1)
    """
    if OCR_ENGINE == "paddleocr":
        try:
            return _extract_paddle(image_bytes)
        except Exception as e:  # noqa: BLE001
            logger.warning("PaddleOCR failed (%s), falling back to Tesseract", e)

    if _tesseract_available:
        return _extract_tesseract(image_bytes)

    raise RuntimeError("No OCR engine available. Install paddleocr or tesseract.")


def _extract_paddle(image_bytes: bytes) -> list[dict[str, Any]]:
    import cv2
    import numpy as np

    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    ocr = _get_paddle_ocr()
    result = ocr.ocr(img, cls=True)

    regions = []
    if not result or not result[0]:
        return regions

    for line in result[0]:
        box_points, (text, confidence) = line
        # box_points is [[x1,y1],[x2,y2],[x3,y3],[x4,y4]]
        xs = [p[0] for p in box_points]
        ys = [p[1] for p in box_points]
        x, y = int(min(xs)), int(min(ys))
        w, h = int(max(xs) - x), int(max(ys) - y)
        regions.append({
            "text": text,
            "boundingBox": {"x": x, "y": y, "w": w, "h": h},
            "confidence": round(float(confidence), 4),
        })

    return regions


def _extract_tesseract(image_bytes: bytes) -> list[dict[str, Any]]:
    import pytesseract
    from PIL import Image

    img = Image.open(io.BytesIO(image_bytes))
    data = pytesseract.image_to_data(img, output_type=pytesseract.Output.DICT)

    # Group words into lines by (block_num, par_num, line_num)
    lines: dict[tuple, dict] = {}
    n_boxes = len(data["text"])
    for i in range(n_boxes):
        conf = int(data["conf"][i])
        text = str(data["text"][i]).strip()
        if conf < 20 or not text:
            continue
        key = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
        if key not in lines:
            lines[key] = {
                "words": [],
                "confs": [],
                "x1": data["left"][i],
                "y1": data["top"][i],
                "x2": data["left"][i] + data["width"][i],
                "y2": data["top"][i] + data["height"][i],
            }
        entry = lines[key]
        entry["words"].append(text)
        entry["confs"].append(conf)
        entry["x1"] = min(entry["x1"], data["left"][i])
        entry["y1"] = min(entry["y1"], data["top"][i])
        entry["x2"] = max(entry["x2"], data["left"][i] + data["width"][i])
        entry["y2"] = max(entry["y2"], data["top"][i] + data["height"][i])

    regions = []
    for entry in lines.values():
        line_text = " ".join(entry["words"]).strip()
        if len(line_text) < 2:
            continue
        avg_conf = sum(entry["confs"]) / len(entry["confs"])
        x, y = entry["x1"], entry["y1"]
        regions.append({
            "text": line_text,
            "boundingBox": {"x": x, "y": y, "w": entry["x2"] - x, "h": entry["y2"] - y},
            "confidence": round(avg_conf / 100, 4),
        })

    return regions
