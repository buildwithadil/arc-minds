import pool from "../db/pool";
import { extractFromImage } from "./visionClient";
import { extractFields, extractFieldsFromImage } from "./llmExtractor";
import { runRuleEngine } from "../ruleEngine";
import type { Declaration } from "../ruleEngine";

export async function runPipeline(inspectionId: string, imagePath: string): Promise<void> {
  const startMs = Date.now();
  try {
    let fields;

    // If Gemini key is available, use vision-direct extraction (much more accurate)
    // Otherwise fall back to OCR → text LLM
    if (process.env.GEMINI_API_KEY) {
      try {
        console.log("[pipeline] Using Gemini Vision for direct field extraction");
        fields = await extractFieldsFromImage(imagePath);
      } catch (visionErr) {
        console.warn("[pipeline] Gemini Vision failed, falling back to OCR:", visionErr);
        const { regions } = await extractFromImage(imagePath);
        fields = await extractFields(regions);
      }
    } else {
      console.log("[pipeline] Using OCR → LLM text extraction");
      const { regions } = await extractFromImage(imagePath);
      fields = await extractFields(regions);
    }

    // Step 3: Persist declarations
    const declarations: Declaration[] = [];
    for (const field of fields) {
      const result = await pool.query(
        `INSERT INTO declarations (inspection_id, field_name, raw_value, bounding_box, confidence)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          inspectionId,
          field.fieldName,
          field.rawValue,
          JSON.stringify(field.boundingBox),
          field.confidence,
        ]
      );
      declarations.push(result.rows[0] as Declaration);
    }

    // Step 4: Rule engine — also records final status
    await runRuleEngine(inspectionId, declarations);

    // Record processing time on success
    const processingMs = Date.now() - startMs;
    await pool.query(
      "UPDATE inspections SET processing_time_ms = $1 WHERE id = $2",
      [processingMs, inspectionId]
    );
  } catch (err) {
    console.error("[pipeline] FAILED for inspection %s:", inspectionId, err);
    await pool.query(
      "UPDATE inspections SET status = $1, updated_at = now() WHERE id = $2",
      ["error", inspectionId]
    );
  }
}
