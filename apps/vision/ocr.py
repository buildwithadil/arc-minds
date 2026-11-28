import os
import io
import logging
from typing import Any

logger = logging.getLogger(__name__)

OCR_ENGINE = os.getenv("OCR_ENGINE", "paddleocr").lower()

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
    except Exception:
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
        except Exception as e:
            logger.warning("PaddleOCR failed (%s), falling back to Tesseract", e)

    if _tesseract_available:
        return _extract_tesseract(image_bytes)

    raise RuntimeError("No OCR engine available. Install paddleocr or tesseract.")


def _extract_paddle(image_bytes: bytes) -> list[dict[str, Any]]:
    import numpy as np
    import cv2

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
    import pandas as pd

    img = Image.open(io.BytesIO(image_bytes))
    data = pytesseract.image_to_data(img, output_type=pytesseract.Output.DATAFRAME)
    data = data[data["conf"] > 0].dropna(subset=["text"])
    data = data[data["text"].str.strip() != ""]

    regions = []
    for _, row in data.iterrows():
        regions.append({
            "text": str(row["text"]).strip(),
            "boundingBox": {
                "x": int(row["left"]),
                "y": int(row["top"]),
                "w": int(row["width"]),
                "h": int(row["height"]),
            },
            "confidence": round(float(row["conf"]) / 100, 4),
        })

    return regions
