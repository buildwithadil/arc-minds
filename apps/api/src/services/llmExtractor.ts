import type { OcrRegion } from "@arc-minds/shared-types";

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

/**
 * Uses an LLM to map raw OCR text regions to structured Legal Metrology fields.
 * The LLM only maps text → field; it never makes compliance decisions.
 */
export async function extractFields(regions: OcrRegion[]): Promise<ExtractedField[]> {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    console.warn("[llm] LLM_API_KEY not set — using heuristic fallback");
    return heuristicFallback(regions);
  }

  const regionList = regions
    .map((r, i) => `${i + 1}. "${r.text}" (confidence: ${r.confidence})`)
    .join("\n");

  const prompt = `
You are a Legal Metrology compliance assistant.
Given the following OCR text regions extracted from a retail package label,
map each relevant text to one of these field names: ${LLM_FIELD_NAMES.join(", ")}.

OCR regions:
${regionList}

Respond ONLY with a JSON array. Each element: { "fieldName": string, "regionIndex": number (1-based) }.
If a field is not found, omit it. Never include a field not in the list above.
`.trim();

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-5-5",
      max_tokens: 512,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    console.error("[llm] API error", res.status);
    return heuristicFallback(regions);
  }

  const data = await res.json() as any;
  const text: string = data?.content?.[0]?.text ?? "[]";

  let mappings: { fieldName: string; regionIndex: number }[] = [];
  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) mappings = JSON.parse(jsonMatch[0]);
  } catch {
    return heuristicFallback(regions);
  }

  return mappings
    .filter((m) => LLM_FIELD_NAMES.includes(m.fieldName) && regions[m.regionIndex - 1])
    .map((m) => {
      const region = regions[m.regionIndex - 1];
      return {
        fieldName: m.fieldName,
        rawValue: region.text,
        boundingBox: region.boundingBox,
        confidence: region.confidence,
      };
    });
}

// Regex-based fallback when LLM is unavailable
function heuristicFallback(regions: OcrRegion[]): ExtractedField[] {
  const fields: ExtractedField[] = [];

  const patterns: Array<{ fieldName: string; re: RegExp }> = [
    { fieldName: "mrp", re: /₹\s*\d+(\.\d{1,2})?|MRP\s*[:₹]\s*\d+/i },
    { fieldName: "net_quantity", re: /\d+(\.\d+)?\s*(g|kg|ml|L|nos)\b/i },
    { fieldName: "mfg_date", re: /mfg\.?\s*date|manufactured\s*on|mfg\s*[:]\s*\d/i },
    { fieldName: "expiry_date", re: /exp\.?\s*date|best\s*before|use\s*by/i },
    { fieldName: "manufacturer_name", re: /manufactured\s*by|mfr\s*[:]/i },
    { fieldName: "consumer_care", re: /consumer\s*care|toll\s*free|helpline/i },
    { fieldName: "country_of_origin", re: /country\s*of\s*origin|made\s*in\s*india/i },
    { fieldName: "fssai_or_license", re: /fssai|lic\.?\s*no|license\s*no/i },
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
