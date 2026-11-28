import pool from "../db/pool";
import { extractFromImage } from "./visionClient";
import { extractFields } from "./llmExtractor";
import { runRuleEngine } from "../ruleEngine";
import type { Declaration } from "@arc-minds/shared-types";

/**
 * Full processing pipeline for a single inspection:
 * 1. Call vision service → OCR regions
 * 2. Call LLM extractor → structured fields
 * 3. Persist declarations to DB
 * 4. Run rule engine → write rule_results, update inspection status
 */
export async function runPipeline(inspectionId: string, imagePath: string): Promise<void> {
  const startMs = Date.now();
  try {
    // Step 1: OCR
    const { regions } = await extractFromImage(imagePath);

    // Step 2: LLM structured extraction
    const fields = await extractFields(regions);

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
