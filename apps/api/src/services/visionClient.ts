import fs from "fs";
import type { ExtractResponse } from "@arc-minds/shared-types";

const VISION_URL = process.env.VISION_SERVICE_URL || "http://localhost:8000";

export async function extractFromImage(imagePath: string): Promise<ExtractResponse> {
  const fileBuffer = fs.readFileSync(imagePath);
  const fileName = imagePath.split("/").pop() ?? "image.jpg";
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "jpg";
  const mimeMap: Record<string, string> = {
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
    webp: "image/webp", bmp: "image/bmp", tiff: "image/tiff", heic: "image/heic",
  };
  const mimeType = mimeMap[ext] || "image/jpeg";
  const form = new FormData();
  form.append("image", new File([fileBuffer], fileName, { type: mimeType }));

  const res = await fetch(`${VISION_URL}/extract`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vision service error ${res.status}: ${text}`);
  }

  return res.json() as Promise<ExtractResponse>;
}
