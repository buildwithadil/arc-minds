import fs from "fs";
import FormData from "form-data";
import fetch from "node-fetch";
import type { ExtractResponse } from "@arc-minds/shared-types";

const VISION_URL = process.env.VISION_SERVICE_URL || "http://localhost:8000";

export async function extractFromImage(imagePath: string): Promise<ExtractResponse> {
  const form = new FormData();
  form.append("image", fs.createReadStream(imagePath));

  const res = await fetch(`${VISION_URL}/extract`, {
    method: "POST",
    body: form,
    headers: form.getHeaders(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vision service error ${res.status}: ${text}`);
  }

  return res.json() as Promise<ExtractResponse>;
}
