import fs from "fs";
import path from "path";
import pool from "../db/pool";
import { runCheck, Rule } from "./checks";
import type { Declaration } from "@arc-minds/shared-types";

const RULES_PATH = path.resolve(__dirname, "../../../../rules/legal-metrology-2011.json");

function loadRules(): Rule[] {
  const raw = fs.readFileSync(RULES_PATH, "utf-8");
  return JSON.parse(raw) as Rule[];
}

export async function runRuleEngine(
  inspectionId: string,
  declarations: Declaration[]
): Promise<void> {
  const rules = loadRules();

  // Build a lookup map: fieldName → declaration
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

  for (const row of inserts) {
    await pool.query(
      `INSERT INTO rule_results (inspection_id, rule_id, passed, severity, reason, declaration_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [row.inspectionId, row.ruleId, row.passed, row.severity, row.reason, row.declarationId]
    );
  }

  // Determine overall inspection status
  const hasViolation = inserts.some((r) => !r.passed && r.severity === "violation");
  const hasWarning = inserts.some((r) => !r.passed && r.severity === "warning");
  const status = hasViolation ? "non_compliant" : hasWarning ? "needs_review" : "compliant";

  await pool.query(
    "UPDATE inspections SET status = $1, updated_at = now() WHERE id = $2",
    [status, inspectionId]
  );
}
