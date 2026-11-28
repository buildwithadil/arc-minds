import { Router, Response, NextFunction } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4, validate as uuidValidate } from "uuid";
import pool from "../db/pool";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { runPipeline } from "../services/pipeline";
import { logAudit } from "../services/auditLog";

function validateUUID(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!uuidValidate(req.params.id)) {
    res.status(400).json({ error: "Invalid inspection ID format" });
    return;
  }
  next();
}
import type {
  CreateInspectionResponse,
  CreateReviewRequest,
  PaginatedResponse,
  Inspection,
} from "@arc-minds/shared-types";

const router = Router();

const storagePath = process.env.REPORT_STORAGE_PATH || "/var/inspections";
fs.mkdirSync(storagePath, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: storagePath,
    filename: (_req, file, cb) => {
      cb(null, `${uuidv4()}${path.extname(file.originalname)}`);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    // Accept all image/* types including image/jxl, image/heic, image/avif
    const isImage = file.mimetype.startsWith("image/") ||
      file.originalname.match(/\.(jxl|heic|heif|avif)$/i);
    if (!isImage) {
      cb(new Error("Only image files are accepted"));
      return;
    }
    cb(null, true);
  },
});

router.post(
  "/",
  requireAuth,
  upload.single("image"),
  async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: "image file is required" });
      return;
    }

    const { product_name, product_category, barcode, notes } = req.body;

    const result = await pool.query(
      `INSERT INTO inspections (image_path, created_by, product_name, product_category, barcode, notes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, status`,
      [
        req.file.path,
        req.officerId,
        product_name || null,
        product_category || null,
        barcode || null,
        notes || null,
      ]
    );

    const { id, status } = result.rows[0];
    const response: CreateInspectionResponse = { inspectionId: id, status };
    res.status(201).json(response);

    await logAudit(req.officerId!, "UPLOAD", `inspection:${id}`, {
      product_name, product_category,
    }, req.socket.remoteAddress);

    runPipeline(id, req.file.path).catch((err) =>
      console.error("[pipeline] error for inspection %s:", id, err)
    );
  }
);

router.get("/", requireAuth, async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1")));
  const pageSize = Math.min(50, parseInt(String(req.query.pageSize || "20")));
  const offset = (page - 1) * pageSize;
  const { status, search, from, to } = req.query;

  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (status && status !== "all") {
    conditions.push(`i.status = $${idx++}`);
    values.push(status);
  }
  if (search) {
    conditions.push(`i.product_name ILIKE $${idx++}`);
    values.push(`%${search}%`);
  }
  if (from) {
    conditions.push(`i.created_at >= $${idx++}`);
    values.push(from);
  }
  if (to) {
    conditions.push(`i.created_at <= $${idx++}`);
    values.push(to);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows, countRow] = await Promise.all([
    pool.query(
      `SELECT i.id, i.status, i.product_name, i.product_category, i.created_by,
              i.created_at, i.updated_at, i.processing_time_ms,
              o.name as officer_name
       FROM inspections i
       LEFT JOIN officers o ON o.id = i.created_by
       ${where}
       ORDER BY i.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, pageSize, offset]
    ),
    pool.query(`SELECT COUNT(*) FROM inspections i ${where}`, values),
  ]);

  const response: PaginatedResponse<Partial<Inspection>> = {
    data: rows.rows,
    total: parseInt(countRow.rows[0].count),
    page,
    pageSize,
  };
  res.json(response);
});

router.get("/:id", requireAuth, validateUUID, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const [inspection, declarations, ruleResults] = await Promise.all([
    pool.query("SELECT * FROM inspections WHERE id = $1", [id]),
    pool.query(
      "SELECT * FROM declarations WHERE inspection_id = $1 ORDER BY created_at",
      [id]
    ),
    pool.query(
      "SELECT * FROM rule_results WHERE inspection_id = $1 ORDER BY created_at",
      [id]
    ),
  ]);

  if (!inspection.rows[0]) {
    res.status(404).json({ error: "Inspection not found" });
    return;
  }

  res.json({
    ...inspection.rows[0],
    declarations: declarations.rows,
    ruleResults: ruleResults.rows,
  });
});

router.get("/:id/image", requireAuth, validateUUID, async (req: AuthRequest, res: Response) => {
  const result = await pool.query(
    "SELECT image_path FROM inspections WHERE id = $1",
    [String(req.params.id)]
  );
  if (!result.rows[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const { image_path } = result.rows[0];
  if (!fs.existsSync(image_path)) {
    res.status(404).json({ error: "Image file not found" });
    return;
  }
  res.sendFile(path.resolve(image_path));
});

router.post("/:id/review", requireAuth, validateUUID, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { decision, note }: CreateReviewRequest = req.body;

  if (!["accepted", "overridden"].includes(decision)) {
    res.status(400).json({ error: "decision must be 'accepted' or 'overridden'" });
    return;
  }

  const result = await pool.query(
    `INSERT INTO officer_reviews (inspection_id, officer_id, decision, note)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [id, req.officerId, decision, note || null]
  );

  const newStatus = decision === "accepted" ? "compliant" : "needs_review";
  await pool.query(
    "UPDATE inspections SET status = $1, updated_at = now() WHERE id = $2",
    [newStatus, id]
  );

  const action = decision === "overridden" ? "OVERRIDE" : "REVIEW";
  await logAudit(req.officerId!, action, `inspection:${id}`, { decision, note }, req.socket.remoteAddress);

  res.status(201).json(result.rows[0]);
});

router.get("/:id/report", requireAuth, validateUUID, async (req: AuthRequest, res: Response) => {
  const { generateReport } = await import("../services/reportGenerator");
  const pdf = await generateReport(String(req.params.id));

  await logAudit(req.officerId!, "EXPORT", `inspection:${req.params.id}`, {}, req.socket.remoteAddress);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="inspection-${req.params.id}.pdf"`
  );
  res.send(pdf);
});

export default router;
