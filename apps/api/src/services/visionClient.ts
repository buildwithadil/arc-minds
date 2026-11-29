import fs from "fs";
import path from "path";
import os from "os";
import { execSync } from "child_process";
import sharp from "sharp";
interface OcrRegion {
  text: string;
  confidence: number;
  boundingBox: { x: number; y: number; w: number; h: number } | null;
}
interface ExtractResponse {
  regions: OcrRegion[];
  processingMs?: number;
}

const VISION_URL = process.env.VISION_SERVICE_URL || "http://localhost:8000";

// Formats sharp cannot decode — need sips (macOS) fallback
const SHARP_UNSUPPORTED = new Set([".jxl", ".heic", ".heif", ".avif"]);

async function toJpegBuffer(imagePath: string): Promise<Buffer> {
  const ext = path.extname(imagePath).toLowerCase();

  // Try sips for formats sharp can't handle (macOS only, no-op on Linux in Docker)
  if (SHARP_UNSUPPORTED.has(ext) && os.platform() === "darwin") {
    try {
      const tmpOut = path.join(os.tmpdir(), `arc-conv-${Date.now()}.jpg`);
      execSync(`sips -s format jpeg "${imagePath}" --out "${tmpOut}"`, { stdio: "pipe" });
      const buf = fs.readFileSync(tmpOut);
      fs.unlinkSync(tmpOut);
      return buf;
    } catch (e) {
      console.warn("[vision] sips conversion failed:", e);
    }
  }

  // Sharp handles JPEG, PNG, WEBP, TIFF, BMP, GIF, etc.
  try {
    return await sharp(imagePath).rotate().jpeg({ quality: 95 }).toBuffer();
  } catch {
    // Last resort: send raw bytes and let the vision service try
    return fs.readFileSync(imagePath);
  }
}

export async function extractFromImage(imagePath: string): Promise<ExtractResponse> {
  const imageBuffer = await toJpegBuffer(imagePath);

  const form = new FormData();
  form.append("image", new File([imageBuffer], "image.jpg", { type: "image/jpeg" }));

  const res = await fetch(`${VISION_URL}/extract`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vision service error ${res.status}: ${text}`);
  }

  return res.json() as Promise<ExtractResponse>;
}
