import os

import uvicorn
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from ocr import extract_regions
from preprocessing import detect_quality_flags, preprocess_image

app = FastAPI(title="ARC MINDS Vision Service", version="1.0.0")

_allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:4000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_methods=["POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/extract")
async def extract(image: UploadFile = File()):  # noqa: B008
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/bmp", "image/tiff", "image/heic", "image/heif"}
    if not image.content_type or (not image.content_type.startswith("image/") and image.content_type not in allowed_types):
        raise HTTPException(status_code=400, detail="File must be an image")

    raw_bytes = await image.read()

    preprocessed, img_array = preprocess_image(raw_bytes)
    quality_flags = detect_quality_flags(img_array)
    regions = extract_regions(preprocessed)

    return {
        "regions": regions,
        "qualityFlags": quality_flags,
    }


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
