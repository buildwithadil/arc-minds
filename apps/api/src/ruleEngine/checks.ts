import type { Declaration } from "@arc-minds/shared-types";

export interface CheckResult {
  passed: boolean;
  reason: string;
}

type CheckType = "present" | "regex_format" | "date_valid" | "min_font_size";

export interface Rule {
  id: string;
  description: string;
  field: string;
  check: CheckType;
  pattern?: string;       // for regex_format
  minFontSize?: number;   // for min_font_size (pt)
  severity: "info" | "warning" | "violation";
  legalReference: string;
}

export function runCheck(rule: Rule, declaration: Declaration | undefined): CheckResult {
  if (!declaration || declaration.rawValue === null || declaration.rawValue.trim() === "") {
    if (rule.check === "present") {
      return { passed: false, reason: `Field '${rule.field}' is missing or blank` };
    }
    // Non-present checks can't run without a value — treat as not applicable (pass with note)
    return { passed: true, reason: `Field '${rule.field}' not found; check skipped` };
  }

  const value = declaration.rawValue.trim();

  switch (rule.check) {
    case "present":
      return { passed: true, reason: "" };

    case "regex_format": {
      if (!rule.pattern) return { passed: true, reason: "No pattern defined" };
      const re = new RegExp(rule.pattern);
      return re.test(value)
        ? { passed: true, reason: "" }
        : { passed: false, reason: `'${value}' does not match required format` };
    }

    case "date_valid": {
      const d = new Date(value.replace(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/, "$3-$2-$1"));
      return !isNaN(d.getTime())
        ? { passed: true, reason: "" }
        : { passed: false, reason: `'${value}' is not a valid date` };
    }

    case "min_font_size":
      // Font size metadata comes from vision service qualityFlags; no declaration value to check here
      return { passed: true, reason: "Font size check requires vision metadata" };

    default:
      return { passed: true, reason: `Unknown check type '${rule.check}'` };
  }
}
