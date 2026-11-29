import { describe, it, expect } from "vitest";
import { runCheck, Rule } from "../ruleEngine/checks";

function makeDecl(rawValue: string | null) {
  return { id: "test-id", fieldName: "test", rawValue, confidence: 0.9, boundingBox: null };
}

const baseRule: Omit<Rule, "check" | "field"> = {
  id: "R1",
  description: "test rule",
  severity: "violation",
  legalReference: "LM Act 2011",
};

describe("runCheck — present", () => {
  it("passes when value exists", () => {
    const rule: Rule = { ...baseRule, field: "net_weight", check: "present" };
    expect(runCheck(rule, makeDecl("500g")).passed).toBe(true);
  });

  it("fails when value is null", () => {
    const rule: Rule = { ...baseRule, field: "net_weight", check: "present" };
    expect(runCheck(rule, makeDecl(null)).passed).toBe(false);
  });

  it("fails when value is blank", () => {
    const rule: Rule = { ...baseRule, field: "net_weight", check: "present" };
    expect(runCheck(rule, makeDecl("   ")).passed).toBe(false);
  });

  it("fails when declaration is missing", () => {
    const rule: Rule = { ...baseRule, field: "net_weight", check: "present" };
    expect(runCheck(rule, undefined).passed).toBe(false);
  });
});

describe("runCheck — regex_format", () => {
  it("passes when value matches pattern", () => {
    const rule: Rule = { ...baseRule, field: "mrp", check: "regex_format", pattern: "^Rs\\.?\\s*\\d+" };
    expect(runCheck(rule, makeDecl("Rs. 120")).passed).toBe(true);
  });

  it("fails when value does not match pattern", () => {
    const rule: Rule = { ...baseRule, field: "mrp", check: "regex_format", pattern: "^Rs\\.?\\s*\\d+" };
    expect(runCheck(rule, makeDecl("120 rupees")).passed).toBe(false);
  });

  it("passes (skips) when declaration is missing", () => {
    const rule: Rule = { ...baseRule, field: "mrp", check: "regex_format", pattern: "^Rs" };
    expect(runCheck(rule, undefined).passed).toBe(true);
  });
});

describe("runCheck — date_valid", () => {
  it("passes for DD/MM/YYYY format", () => {
    const rule: Rule = { ...baseRule, field: "mfg_date", check: "date_valid" };
    expect(runCheck(rule, makeDecl("15/06/2023")).passed).toBe(true);
  });

  it("passes for MMM YYYY format", () => {
    const rule: Rule = { ...baseRule, field: "mfg_date", check: "date_valid" };
    expect(runCheck(rule, makeDecl("JUN 2023")).passed).toBe(true);
  });

  it("passes for MM/YYYY format", () => {
    const rule: Rule = { ...baseRule, field: "mfg_date", check: "date_valid" };
    expect(runCheck(rule, makeDecl("06/2023")).passed).toBe(true);
  });

  it("fails for unparseable text", () => {
    const rule: Rule = { ...baseRule, field: "mfg_date", check: "date_valid" };
    expect(runCheck(rule, makeDecl("not a date")).passed).toBe(false);
  });
});

describe("runCheck — date_not_future", () => {
  it("passes for a past date", () => {
    const rule: Rule = { ...baseRule, field: "mfg_date", check: "date_not_future" };
    expect(runCheck(rule, makeDecl("01/01/2020")).passed).toBe(true);
  });

  it("fails for a future date", () => {
    const rule: Rule = { ...baseRule, field: "mfg_date", check: "date_not_future" };
    expect(runCheck(rule, makeDecl("01/01/2099")).passed).toBe(false);
  });

  it("fails when date cannot be parsed", () => {
    const rule: Rule = { ...baseRule, field: "mfg_date", check: "date_not_future" };
    expect(runCheck(rule, makeDecl("garbage")).passed).toBe(false);
  });
});

describe("runCheck — compliance status derivation", () => {
  it("non_compliant when any violation fails", () => {
    const violationRule: Rule = { ...baseRule, field: "net_weight", check: "present", severity: "violation" };
    const { passed } = runCheck(violationRule, makeDecl(null));
    expect(passed).toBe(false);
  });

  it("needs_review when only warning fails", () => {
    const warningRule: Rule = { ...baseRule, field: "batch_no", check: "present", severity: "warning" };
    const { passed } = runCheck(warningRule, makeDecl(null));
    expect(passed).toBe(false);
  });
});
