import fs from "fs";
import type { ExtractResponse } from "@arc-minds/shared-types";

const VISION_URL = process.env.VISION_SERVICE_URL || "http://localhost:8000";

export async function extractFromImage(imagePath: string): Promise<ExtractResponse> {
  const fileBuffer = fs.readFileSync(imagePath);
  const fileName = imagePath.split("/").pop() ?? "image.jpg";
  const form = new FormData();
  form.append("image", new File([fileBuffer], fileName, { type: "image/jpeg" }));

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
