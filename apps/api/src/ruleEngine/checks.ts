export interface Declaration {
  id: string;
  fieldName: string;
  rawValue: string | null;
  confidence: number | null;
  boundingBox: { x: number; y: number; w: number; h: number } | null;
}

export interface CheckResult {
  passed: boolean;
  reason: string;
}

type CheckType = "present" | "regex_format" | "date_valid" | "date_not_future" | "min_font_size";

export interface Rule {
  id: string;
  description: string;
  field: string;
  check: CheckType;
  pattern?: string;
  minFontSize?: number;
  severity: "info" | "warning" | "violation";
  legalReference: string;
}

/**
 * Attempt to parse a date from raw OCR text.
 * Handles: DD/MM/YYYY, MM/YYYY, MMM YYYY, YYYY-MM-DD, "JAN 2023", "01-2023", etc.
 */
function parseOcrDate(raw: string): Date | null {
  const s = raw.trim();

  // ISO-ish: YYYY-MM-DD
  let m = s.match(/(\d{4})[\/\-](\d{2})[\/\-](\d{2})/);
  if (m) {
    const d = new Date(`${m[1]}-${m[2]}-${m[3]}`);
    if (!isNaN(d.getTime())) return d;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) {
    const d = new Date(`${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`);
    if (!isNaN(d.getTime())) return d;
  }

  // MM/YYYY or MM-YYYY
  m = s.match(/(\d{1,2})[\/\-](\d{4})/);
  if (m) {
    const d = new Date(`${m[2]}-${m[1].padStart(2, "0")}-01`);
    if (!isNaN(d.getTime())) return d;
  }

  // MMM YYYY or MMM/YYYY (JAN 2023, FEB-2024)
  m = s.match(/([A-Za-z]{3})[\s\/\-](\d{4})/);
  if (m) {
    const d = new Date(`${m[1]} 1 ${m[2]}`);
    if (!isNaN(d.getTime())) return d;
  }

  // Bare 4-digit year
  m = s.match(/\b(\d{4})\b/);
  if (m) {
    const d = new Date(`${m[1]}-01-01`);
    if (!isNaN(d.getTime())) return d;
  }

  return null;
}

export function runCheck(rule: Rule, declaration: Declaration | undefined): CheckResult {
  if (!declaration || declaration.rawValue === null || declaration.rawValue.trim() === "") {
    if (rule.check === "present") {
      return { passed: false, reason: `Field '${rule.field}' is missing or blank` };
    }
    return { passed: true, reason: `Field '${rule.field}' not found; check skipped` };
  }

  const value = declaration.rawValue.trim();

  switch (rule.check) {
    case "present":
      return { passed: true, reason: "" };

    case "regex_format": {
      if (!rule.pattern) return { passed: true, reason: "No pattern defined" };
      const re = new RegExp(rule.pattern, "i");
      return re.test(value)
        ? { passed: true, reason: "" }
        : { passed: false, reason: `Value '${value.substring(0, 60)}' does not match required format` };
    }

    case "date_valid": {
      const d = parseOcrDate(value);
      return d
        ? { passed: true, reason: "" }
        : { passed: false, reason: `'${value.substring(0, 60)}' could not be parsed as a date` };
    }

    case "date_not_future": {
      const d = parseOcrDate(value);
      if (!d) return { passed: false, reason: `'${value.substring(0, 60)}' could not be parsed as a date` };
      return d > new Date()
        ? { passed: false, reason: `Manufacturing date '${value}' is in the future` }
        : { passed: true, reason: "" };
    }

    case "min_font_size":
      return { passed: true, reason: "Font size check requires vision metadata" };

    default:
      return { passed: true, reason: `Unknown check type '${rule.check}'` };
  }
}
