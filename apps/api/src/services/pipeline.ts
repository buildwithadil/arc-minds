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

    // Persist declarations + run rule engine inside a single transaction so
    // partial results never reach the DB on failure
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Bulk-insert all declarations in one round-trip using unnest()
      let declarations: Declaration[] = [];
      if (fields.length > 0) {
        const fieldNames = fields.map((f) => f.fieldName);
        const rawValues = fields.map((f) => f.rawValue);
        const boundingBoxes = fields.map((f) => JSON.stringify(f.boundingBox));
        const confidences = fields.map((f) => f.confidence);

        const { rows } = await client.query<Declaration>(
          `INSERT INTO declarations (inspection_id, field_name, raw_value, bounding_box, confidence)
           SELECT $1, unnest($2::text[]), unnest($3::text[]), unnest($4::text[])::jsonb, unnest($5::float[])
           RETURNING *`,
          [inspectionId, fieldNames, rawValues, boundingBoxes, confidences]
        );
        declarations = rows;
      }

      await runRuleEngine(inspectionId, declarations, client);

      const processingMs = Date.now() - startMs;
      await client.query(
        "UPDATE inspections SET processing_time_ms = $1 WHERE id = $2",
        [processingMs, inspectionId]
      );

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("[pipeline] FAILED for inspection %s:", inspectionId, err);
    await pool.query(
      "UPDATE inspections SET status = $1, updated_at = now() WHERE id = $2",
      ["error", inspectionId]
    );
  }
}
