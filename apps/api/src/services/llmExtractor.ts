import fs from "fs";
import sharp from "sharp";
import path from "path";

export interface OcrRegion {
  text: string;
  confidence: number;
  boundingBox: { x: number; y: number; w: number; h: number } | null;
}

const LLM_FIELD_NAMES = [
  "mrp",
  "net_quantity",
  "mfg_date",
  "expiry_date",
  "manufacturer_name",
  "manufacturer_address",
  "consumer_care",
  "country_of_origin",
  "fssai_or_license",
];

export interface ExtractedField {
  fieldName: string;
  rawValue: string;
  boundingBox: OcrRegion["boundingBox"];
  confidence: number;
}

function buildPrompt(regions: OcrRegion[]): string {
  const fullText = regions.map(r => r.text).join("\n");

  return `You are a Legal Metrology compliance expert for Indian retail packaging (Legal Metrology Act 2011).
Read the following OCR text from a product label and extract the ACTUAL VALUES for each field.

CRITICAL: Extract the VALUE after the label, not the label itself.
- "Manufactured by: Tata Consumer Products" → manufacturer_name = "Tata Consumer Products"
- "MRP Rs. 118" → mrp = "Rs. 118"
- "Best Before: 30-APR-25" → expiry_date = "30-APR-25"
- "Net Wt. 200 g" → net_quantity = "200 g"
- "FSSAI Lic. No. 10012021000251" → fssai_or_license = "10012021000251"

Fields to extract:
- mrp: Maximum Retail Price (e.g. "Rs. 118", "₹26.00", "MRP Rs:118")
- net_quantity: Net weight or volume (e.g. "200 g", "1 kg", "500 ml")
- mfg_date: Manufacturing or packaging date (e.g. "20-APR-24", "Nov 2026", "Pkd: 20-APR-24")
- expiry_date: Expiry or Best Before date (e.g. "30-APR-25", "12 months from packaging")
- manufacturer_name: Manufacturer or packer company name
- manufacturer_address: Full address of manufacturer or packer
- consumer_care: Customer care phone number or email
- country_of_origin: Country of manufacture (e.g. "India")
- fssai_or_license: FSSAI license number, typically 14 digits

OCR Text:
${fullText}

Respond ONLY with a JSON object. Use null for fields not visible in the text. Example:
{
  "mrp": "Rs. 118",
  "net_quantity": "200 g",
  "mfg_date": "20-APR-24",
  "expiry_date": "30-APR-25",
  "manufacturer_name": "AmulFed Dairy (A Unit of GCMMF Ltd.)",
  "manufacturer_address": "Bhat - 382428, Dist. Gandhinagar, India",
  "consumer_care": "1800 258 3333",
  "country_of_origin": "India",
  "fssai_or_license": "10012021000251"
}`.trim();
}

function parseJsonObject(text: string): Record<string, string | null> {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    }
  } catch { /* fall through */ }
  return {};
}

async function callGroq(prompt: string): Promise<string> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "qwen/qwen3.8-27b",
      max_tokens: 512,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Groq error ${res.status}: ${await res.text().catch(() => "")}`);
  const data = await res.json() as any;
  return data?.choices?.[0]?.message?.content ?? "[]";
}

async function callGemini(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: AbortSignal.timeout(30_000),
    }
  );
  if (!res.ok) throw new Error(`Gemini error ${res.status}: ${await res.text().catch(() => "")}`);
  const data = await res.json() as any;
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
}

async function callAnthropic(prompt: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.LLM_API_KEY!,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5",
      max_tokens: 512,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Anthropic error ${res.status}: ${await res.text().catch(() => "")}`);
  const data = await res.json() as any;
  return data?.content?.[0]?.text ?? "[]";
}

export async function extractFields(regions: OcrRegion[]): Promise<ExtractedField[]> {
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const anthropicKey = process.env.LLM_API_KEY;

  const hasGroq = !!groqKey;
  const hasGemini = !!geminiKey;
  const hasAnthropic = !!anthropicKey && anthropicKey.startsWith("sk-ant");

  if (!hasGroq && !hasGemini && !hasAnthropic) {
    console.warn("[llm] No LLM API key set — using heuristic fallback");
    return heuristicFallback(regions);
  }

  const prompt = buildPrompt(regions);

  try {
    let responseText: string;
    if (hasGroq) {
      responseText = await callGroq(prompt);
    } else if (hasGemini) {
      responseText = await callGemini(prompt);
    } else {
      responseText = await callAnthropic(prompt);
    }

    const parsed = parseJsonObject(responseText);
    const results: ExtractedField[] = [];
    for (const [fieldName, rawValue] of Object.entries(parsed)) {
      if (!LLM_FIELD_NAMES.includes(fieldName)) continue;
      if (!rawValue || typeof rawValue !== "string" || rawValue.trim().length === 0) continue;
      const val = rawValue.trim();
      // Try to find matching OCR region for bounding box
      const valLower = val.toLowerCase();
      const matchedRegion = regions.find(r =>
        r.text.toLowerCase().includes(valLower) ||
        valLower.includes(r.text.toLowerCase())
      );
      results.push({
        fieldName,
        rawValue: val,
        boundingBox: matchedRegion?.boundingBox ?? null,
        confidence: matchedRegion?.confidence ?? 0.8,
      });
    }
    return results;
  } catch (err) {
    console.error("[llm] API call failed:", err);
    return heuristicFallback(regions);
  }
}

// Regex-based fallback when LLM is unavailable
function heuristicFallback(regions: OcrRegion[]): ExtractedField[] {
  const fields: ExtractedField[] = [];

  const patterns: Array<{ fieldName: string; re: RegExp }> = [
    { fieldName: "mrp", re: /₹\s*\d+(\.\d{1,2})?|MRP\s*[:₹\s]\s*\d+/i },
    { fieldName: "net_quantity", re: /\d+(\.\d+)?\s*(g|gm|kg|kgs|ml|L|ltr|ltrs|nos|pcs)\b/i },
    { fieldName: "mfg_date", re: /mfg\.?\s*date|manufactured\s*on|mfg\s*[:]\s*\d/i },
    { fieldName: "expiry_date", re: /exp\.?\s*date|best\s*before|use\s*by/i },
    { fieldName: "manufacturer_name", re: /manufactured\s*by|mfr\s*[:]/i },
    { fieldName: "manufacturer_address", re: /manufactured\s+by[:\s]+(.+?)(?:mrp|net|mfg|exp|$)/i },
    { fieldName: "consumer_care", re: /consumer\s*care|toll\s*free|helpline|\d{10,}/i },
    { fieldName: "country_of_origin", re: /country\s*of\s*origin|made\s*in\s*india/i },
    { fieldName: "fssai_or_license", re: /fssai|lic\.?\s*no|license\s*no|\d{14}/i },
  ];

  const usedFields = new Set<string>();

  for (const region of regions) {
    for (const { fieldName, re } of patterns) {
      if (!usedFields.has(fieldName) && re.test(region.text)) {
        fields.push({
          fieldName,
          rawValue: region.text,
          boundingBox: region.boundingBox,
          confidence: region.confidence,
        });
        usedFields.add(fieldName);
        break;
      }
    }
  }

  return fields;
}

/**
 * Vision-direct extraction — sends the image straight to Gemini Vision.
 * Bypasses OCR entirely; much more reliable for real product photos.
 */
export async function extractFieldsFromImage(imagePath: string): Promise<ExtractedField[]> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY not set");

  // Convert to JPEG for Gemini (handles JXL, HEIC, PNG, etc.)
  const ext = path.extname(imagePath).toLowerCase();
  let imageBuffer: Buffer;
  if ([".jpg", ".jpeg"].includes(ext)) {
    imageBuffer = fs.readFileSync(imagePath);
  } else {
    imageBuffer = await sharp(imagePath).jpeg({ quality: 95 }).toBuffer();
  }
  const base64 = imageBuffer.toString("base64");

  const prompt = `You are a Legal Metrology compliance expert for Indian retail packaging (Legal Metrology Act 2011).
Carefully read this product label image and extract these fields exactly as printed:

- mrp: Maximum Retail Price e.g. "Rs. 118", "₹26.00", "MRP Rs:118"
- net_quantity: Net weight or volume e.g. "200 g", "1 kg", "500 ml"
- mfg_date: Manufacturing or packaging date e.g. "20-APR-24", "Nov 2026", "Pkd: 20-APR-24"
- expiry_date: Expiry or Best Before date e.g. "30-APR-25", "12 months from packaging"
- manufacturer_name: Name of manufacturer or unit that made it
- manufacturer_address: Full address of manufacturer
- consumer_care: Customer care phone number or email
- country_of_origin: Country of manufacture (usually "India")
- fssai_or_license: FSSAI license number (14 digits) e.g. "10012021000251"

Respond ONLY with a JSON object. Use null for fields not visible. Example:
{
  "mrp": "Rs. 118",
  "net_quantity": "200 g",
  "mfg_date": "20-APR-24",
  "expiry_date": "30-APR-25",
  "manufacturer_name": "AmulFed Dairy (A Unit of GCMMF Ltd.)",
  "manufacturer_address": "Bhat - 382428, Dist. Gandhinagar, India",
  "consumer_care": "1800 258 3333",
  "country_of_origin": "India",
  "fssai_or_license": "10012021000251"
}`;

  const MODELS = ["gemini-3.8-flash", "gemini-2.0-flash-exp", "gemini-1.5-flash-latest"];
  let res: Response | null = null;

  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [
              { inline_data: { mime_type: "image/jpeg", data: base64 } },
              { text: prompt },
            ]}],
            generationConfig: { temperature: 0.1, maxOutputTokens: 1024 },
          }),
          signal: AbortSignal.timeout(45_000),
        }
      );
      if (res.ok) break;
      if (res.status === 503 && attempt === 0) {
        await new Promise(r => setTimeout(r, 3000));
        continue;
      }
      break;
    }
    if (res?.ok) break;
    console.warn(`[gemini-vision] model ${model} failed (${res?.status}), trying next`);
  }

  if (!res?.ok) {
    const err = await res?.text().catch(() => "");
    throw new Error(`Gemini Vision error ${res?.status}: ${err}`);
  }

  const data = await res.json() as any;
  const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  console.log("[gemini-vision] raw response:", text.slice(0, 300));

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return [];

  let parsed: Record<string, string | null>;
  try { parsed = JSON.parse(jsonMatch[0]); } catch { return []; }

  return Object.entries(parsed)
    .filter(([k, v]) => LLM_FIELD_NAMES.includes(k) && v && typeof v === "string" && v.trim().length > 0)
    .map(([fieldName, rawValue]) => ({
      fieldName,
      rawValue: (rawValue as string).trim(),
      boundingBox: null,
      confidence: 0.95,
    }));
}
