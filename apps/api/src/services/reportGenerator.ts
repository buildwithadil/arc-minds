import PDFDocument from "pdfkit";
import pool from "../db/pool";

const BRAND_BLUE = "#1D4ED8";
const BRAND_DARK = "#0F172A";
const GRAY_600 = "#475569";
const GRAY_300 = "#CBD5E1";
const SUCCESS = "#166534";
const DANGER = "#991b1b";
const WARNING = "#92400e";
const INFO = "#1e40af";

function formatINDate(d: Date): string {
  return d.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata",
  }) + " IST";
}

function statusColor(status: string): string {
  switch (status) {
    case "compliant": return SUCCESS;
    case "non_compliant": return DANGER;
    case "needs_review": return WARNING;
    case "error": return GRAY_600;
    default: return BRAND_DARK;
  }
}

function statusLabel(status: string): string {
  switch (status) {
    case "compliant": return "COMPLIANT";
    case "non_compliant": return "NON-COMPLIANT";
    case "needs_review": return "NEEDS REVIEW";
    case "error": return "PROCESSING ERROR";
    default: return status.toUpperCase();
  }
}

export async function generateReport(inspectionId: string): Promise<Buffer> {
  const [inspection, declarations, ruleResults, review, officer] = await Promise.all([
    pool.query("SELECT i.*, o.name as officer_name, o.email as officer_email, o.role as officer_role FROM inspections i LEFT JOIN officers o ON o.id = i.created_by WHERE i.id = $1", [inspectionId]),
    pool.query("SELECT * FROM declarations WHERE inspection_id = $1 ORDER BY field_name", [inspectionId]),
    pool.query("SELECT * FROM rule_results WHERE inspection_id = $1 ORDER BY passed ASC, severity DESC", [inspectionId]),
    pool.query("SELECT r.*, o.name as reviewer_name FROM officer_reviews r LEFT JOIN officers o ON o.id = r.officer_id WHERE r.inspection_id = $1 ORDER BY r.created_at DESC LIMIT 1", [inspectionId]),
    pool.query("SELECT * FROM officers WHERE id = (SELECT created_by FROM inspections WHERE id = $1)", [inspectionId]),
  ]);

  if (!inspection.rows[0]) throw new Error(`Inspection ${inspectionId} not found`);

  const insp = inspection.rows[0];
  const reviewRow = review.rows[0];
  const caseRef = `ARC-${inspectionId.slice(0, 8).toUpperCase()}`;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = 495; // usable width (595 - 2*50)
    const margin = 50;

    // ── TOP HEADER BAND ──
    doc.rect(0, 0, 595, 80).fill(BRAND_BLUE);
    doc.fillColor("#ffffff").fontSize(20).font("Helvetica-Bold")
      .text("ARC MINDS", margin, 22, { width: W });
    doc.fontSize(9).font("Helvetica")
      .text("Legal Metrology Compliance Report", margin, 46, { width: W });
    doc.fontSize(8)
      .text(`Ministry of Consumer Affairs, Food & Public Distribution  |  Legal Metrology Division`, margin, 60, { width: W });

    // ── STATUS BADGE (top-right) ──
    const statusW = 160;
    const statusX = 595 - margin - statusW;
    doc.fillColor("#ffffff").fontSize(8).font("Helvetica-Bold")
      .text("COMPLIANCE STATUS", statusX, 20, { width: statusW, align: "right" });
    doc.fontSize(14).font("Helvetica-Bold").fillColor(insp.status === "compliant" ? "#86efac" : "#fca5a5")
      .text(statusLabel(insp.status), statusX, 36, { width: statusW, align: "right" });

    // ── CASE REFERENCE ROW ──
    doc.rect(0, 80, 595, 36).fill("#F1F5F9");
    doc.fillColor(GRAY_600).fontSize(8).font("Helvetica")
      .text(`Case Reference: `, margin, 92, { continued: true })
      .font("Helvetica-Bold").fillColor(BRAND_DARK)
      .text(caseRef, { continued: true })
      .font("Helvetica").fillColor(GRAY_600)
      .text(`   |   Generated: ${formatINDate(new Date())}   |   Inspection ID: ${inspectionId}`, { width: W });

    // ── META GRID ──
    let y = 136;
    doc.fillColor(BRAND_DARK).fontSize(11).font("Helvetica-Bold").text("Inspection Details", margin, y);
    y += 18;
    doc.rect(margin, y, W, 1).fill(GRAY_300);
    y += 10;

    const metaItems: [string, string][] = [
      ["Product Name", insp.product_name || "—"],
      ["Category", insp.product_category || "—"],
      ["Barcode / SKU", insp.barcode || "—"],
      ["Submitted By", `${insp.officer_name || "—"} (${insp.officer_role || "officer"})`],
      ["Submission Date", formatINDate(new Date(insp.created_at))],
      ["Processing Time", insp.processing_time_ms ? `${(insp.processing_time_ms / 1000).toFixed(2)}s` : "—"],
      ["Notes", insp.notes || "—"],
    ];

    for (const [label, value] of metaItems) {
      doc.fillColor(GRAY_600).fontSize(8).font("Helvetica").text(label, margin, y, { width: 160 });
      doc.fillColor(BRAND_DARK).fontSize(9).font("Helvetica-Bold").text(value, margin + 165, y, { width: W - 165 });
      y += 16;
    }

    // ── RULE RESULTS ──
    y += 10;
    doc.fillColor(BRAND_DARK).fontSize(11).font("Helvetica-Bold").text("Compliance Rule Results", margin, y);
    y += 18;
    doc.rect(margin, y, W, 1).fill(GRAY_300);
    y += 8;

    const violations = ruleResults.rows.filter((r) => !r.passed && r.severity === "violation");
    const warnings = ruleResults.rows.filter((r) => !r.passed && r.severity === "warning");
    const passed = ruleResults.rows.filter((r) => r.passed);
    const infoFailed = ruleResults.rows.filter((r) => !r.passed && r.severity === "info");

    const renderRuleGroup = (rows: typeof ruleResults.rows, color: string, groupLabel: string) => {
      if (!rows.length) return;
      doc.fillColor(color).fontSize(8).font("Helvetica-Bold").text(groupLabel, margin, y);
      y += 14;
      for (const r of rows) {
        if (y > 720) { doc.addPage(); y = 50; }
        const icon = r.passed ? "✓" : "✗";
        doc.fillColor(color).fontSize(9).font("Helvetica-Bold")
          .text(`${icon} ${r.rule_id}`, margin + 8, y, { width: W - 8, continued: false });
        if (r.reason) {
          doc.fillColor(GRAY_600).fontSize(8).font("Helvetica")
            .text(r.reason, margin + 20, y + 11, { width: W - 20 });
          y += 24;
        } else {
          y += 14;
        }
      }
      y += 4;
    };

    renderRuleGroup(violations, DANGER, "VIOLATIONS");
    renderRuleGroup(warnings, WARNING, "WARNINGS");
    renderRuleGroup(infoFailed, INFO, "INFO / ADVISORY");
    renderRuleGroup(passed, SUCCESS, "PASSED");

    // ── EXTRACTED FIELDS ──
    if (declarations.rows.length > 0) {
      if (y > 650) { doc.addPage(); y = 50; }
      y += 10;
      doc.fillColor(BRAND_DARK).fontSize(11).font("Helvetica-Bold").text("Extracted Label Fields", margin, y);
      y += 18;
      doc.rect(margin, y, W, 1).fill(GRAY_300);
      y += 8;

      for (const d of declarations.rows) {
        if (y > 720) { doc.addPage(); y = 50; }
        const confPct = d.confidence ? `${Math.round(Number(d.confidence) * 100)}%` : "—";
        doc.fillColor(GRAY_600).fontSize(8).font("Helvetica")
          .text(String(d.field_name).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), margin, y, { width: 160, continued: false });
        doc.fillColor(BRAND_DARK).fontSize(8).font("Helvetica-Bold")
          .text(d.raw_value || "(not extracted)", margin + 165, y, { width: W - 215, continued: false });
        doc.fillColor(GRAY_600).fontSize(7).font("Helvetica")
          .text(`conf: ${confPct}`, margin + W - 45, y, { width: 45, align: "right" });
        y += 14;
      }
    }

    // ── OFFICER REVIEW RECORD ──
    if (reviewRow) {
      if (y > 680) { doc.addPage(); y = 50; }
      y += 16;
      doc.fillColor(BRAND_DARK).fontSize(11).font("Helvetica-Bold").text("Officer Review Record", margin, y);
      y += 18;
      doc.rect(margin, y, W, 1).fill(GRAY_300);
      y += 8;
      doc.fillColor(GRAY_600).fontSize(8).font("Helvetica").text("Reviewed By", margin, y, { width: 160 });
      doc.fillColor(BRAND_DARK).fontSize(9).font("Helvetica-Bold").text(reviewRow.reviewer_name || "—", margin + 165, y);
      y += 14;
      doc.fillColor(GRAY_600).fontSize(8).font("Helvetica").text("Decision", margin, y, { width: 160 });
      doc.fillColor(BRAND_DARK).fontSize(9).font("Helvetica-Bold").text(String(reviewRow.decision).toUpperCase(), margin + 165, y);
      y += 14;
      if (reviewRow.note) {
        doc.fillColor(GRAY_600).fontSize(8).font("Helvetica").text("Note", margin, y, { width: 160 });
        doc.fillColor(BRAND_DARK).fontSize(8).font("Helvetica").text(reviewRow.note, margin + 165, y, { width: W - 165 });
        y += 14;
      }
      doc.fillColor(GRAY_600).fontSize(8).font("Helvetica").text("Review Date", margin, y, { width: 160 });
      doc.fillColor(BRAND_DARK).fontSize(8).font("Helvetica").text(formatINDate(new Date(reviewRow.created_at)), margin + 165, y);
      y += 14;
    }

    // ── FOOTER ──
    const footerY = 790;
    doc.rect(0, footerY - 10, 595, 1).fill(GRAY_300);
    doc.fillColor(GRAY_600).fontSize(7).font("Helvetica")
      .text(
        `This report is an automated output of the ARC MINDS AI-assisted compliance checking system and is intended for use by authorised Legal Metrology officers only. ` +
        `It does not constitute a final legal determination. All findings must be reviewed and confirmed by a qualified officer before enforcement action is taken. ` +
        `Case Ref: ${caseRef}  |  Generated: ${formatINDate(new Date())}`,
        margin, footerY + 2, { width: W, align: "center" }
      );

    doc.end();
  });
}
