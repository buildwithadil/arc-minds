import os
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from preprocessing import preprocess_image, detect_quality_flags
from ocr import extract_regions

app = FastAPI(title="ARC MINDS Vision Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/extract")
async def extract(image: UploadFile = File(...)):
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
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
