import fs from "fs";
import path from "path";
import { PoolClient } from "pg";
import pool from "../db/pool";
import { runCheck, Rule } from "./checks";

export interface Declaration {
  id: string;
  fieldName: string;
  rawValue: string | null;
  confidence: number | null;
  boundingBox: { x: number; y: number; w: number; h: number } | null;
}

const RULES_PATH = path.resolve(__dirname, "../../../../rules/legal-metrology-2011.json");

// Cache rules after first load — JSON is static at runtime
let cachedRules: Rule[] | null = null;
function loadRules(): Rule[] {
  if (!cachedRules) {
    const raw = fs.readFileSync(RULES_PATH, "utf-8");
    cachedRules = JSON.parse(raw) as Rule[];
  }
  return cachedRules;
}

export async function runRuleEngine(
  inspectionId: string,
  declarations: Declaration[],
  client?: PoolClient
): Promise<void> {
  const db = client ?? pool;
  const rules = loadRules();

  const byField = new Map<string, Declaration>();
  for (const d of declarations) {
    byField.set(d.fieldName, d);
  }

  const inserts = rules.map((rule) => {
    const declaration = byField.get(rule.field);
    const { passed, reason } = runCheck(rule, declaration);
    return {
      inspectionId,
      ruleId: rule.id,
      passed,
      severity: rule.severity,
      reason,
      declarationId: declaration?.id ?? null,
    };
  });

  // Bulk-insert all rule results in one round-trip
  if (inserts.length > 0) {
    const iIds = inserts.map((r) => r.inspectionId);
    const rIds = inserts.map((r) => r.ruleId);
    const passed = inserts.map((r) => r.passed);
    const severities = inserts.map((r) => r.severity);
    const reasons = inserts.map((r) => r.reason);
    const declIds = inserts.map((r) => r.declarationId);

    await db.query(
      `INSERT INTO rule_results (inspection_id, rule_id, passed, severity, reason, declaration_id)
       SELECT unnest($1::uuid[]), unnest($2::text[]), unnest($3::bool[]),
              unnest($4::text[]), unnest($5::text[]), unnest($6::uuid[])`,
      [iIds, rIds, passed, severities, reasons, declIds]
    );
  }

  const hasViolation = inserts.some((r) => !r.passed && r.severity === "violation");
  const hasWarning = inserts.some((r) => !r.passed && r.severity === "warning");
  const status = hasViolation ? "non_compliant" : hasWarning ? "needs_review" : "compliant";

  await db.query(
    "UPDATE inspections SET status = $1, updated_at = now() WHERE id = $2",
    [status, inspectionId]
  );
}
