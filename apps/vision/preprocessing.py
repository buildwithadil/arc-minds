import io
import cv2
import numpy as np
from PIL import Image
from typing import Tuple


def preprocess_image(raw_bytes: bytes) -> Tuple[bytes, np.ndarray]:
    """
    Decode, deskew, denoise, and normalize the image.
    Returns preprocessed JPEG bytes and the numpy array for quality analysis.
    """
    # Try OpenCV first
    nparr = np.frombuffer(raw_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    # Fallback to Pillow (handles PNG, WEBP, BMP, TIFF, HEIC via pillow-heif, etc.)
    if img is None:
        try:
            pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
            img = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
        except Exception as e:
            raise ValueError(f"Could not decode image: {e}")

    if img is None:
        raise ValueError("Could not decode image")

    img = _deskew(img)
    img = _denoise(img)
    img = _normalize_brightness(img)

    _, encoded = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 95])
    return encoded.tobytes(), img


def detect_quality_flags(img: np.ndarray) -> list[str]:
    """Return a list of quality issues detected in the image."""
    flags = []
    if _is_blurry(img):
        flags.append("blur_detected")
    if _has_glare(img):
        flags.append("glare_detected")
    return flags


def _deskew(img: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray = cv2.bitwise_not(gray)
    thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)[1]
    coords = np.column_stack(np.where(thresh > 0))
    if len(coords) == 0:
        return img
    angle = cv2.minAreaRect(coords)[-1]
    # minAreaRect returns angles in [-90, 0); normalize
    angle = -(90 + angle) if angle < -45 else -angle
    if abs(angle) < 0.5:
        return img
    h, w = img.shape[:2]
    center = (w // 2, h // 2)
    M = cv2.getRotationMatrix2D(center, angle, 1.0)
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def _denoise(img: np.ndarray) -> np.ndarray:
    return cv2.fastNlMeansDenoisingColored(img, None, 10, 10, 7, 21)


def _normalize_brightness(img: np.ndarray) -> np.ndarray:
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l = clahe.apply(l)
    lab = cv2.merge((l, a, b))
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)


def _is_blurry(img: np.ndarray, threshold: float = 100.0) -> bool:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var()) < threshold


def _has_glare(img: np.ndarray, threshold: float = 0.02) -> bool:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    overexposed = np.sum(gray > 240)
    return float(overexposed) / gray.size > threshold
