import { Router, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import pool from "../db/pool";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { runPipeline } from "../services/pipeline";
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
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are accepted"));
      return;
    }
    cb(null, true);
  },
});

// POST /api/inspections — upload image, kick off processing pipeline
router.post(
  "/",
  requireAuth,
  upload.single("image"),
  async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: "image file is required" });
      return;
    }

    const result = await pool.query(
      `INSERT INTO inspections (image_path, created_by)
       VALUES ($1, $2)
       RETURNING id, status`,
      [req.file.path, req.officerId]
    );

    const { id, status } = result.rows[0];
    const response: CreateInspectionResponse = { inspectionId: id, status };
    res.status(201).json(response);

    // Run the full OCR → LLM → rule engine pipeline asynchronously
    runPipeline(id, req.file.path).catch((err) =>
      console.error("[pipeline] error for inspection %s:", id, err)
    );
  }
);

// GET /api/inspections — paginated queue
router.get("/", requireAuth, async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1")));
  const pageSize = Math.min(50, parseInt(String(req.query.pageSize || "20")));
  const offset = (page - 1) * pageSize;

  const [rows, countRow] = await Promise.all([
    pool.query(
      `SELECT id, status, image_path, created_by, created_at, updated_at
       FROM inspections
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [pageSize, offset]
    ),
    pool.query("SELECT COUNT(*) FROM inspections"),
  ]);

  const response: PaginatedResponse<Partial<Inspection>> = {
    data: rows.rows,
    total: parseInt(countRow.rows[0].count),
    page,
    pageSize,
  };
  res.json(response);
});

// GET /api/inspections/:id — full inspection with declarations and rule results
router.get("/:id", requireAuth, async (req: AuthRequest, res: Response) => {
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

// POST /api/inspections/:id/review — officer override
router.post("/:id/review", requireAuth, async (req: AuthRequest, res: Response) => {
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

  // Update inspection status based on review decision
  const newStatus = decision === "accepted" ? "compliant" : "needs_review";
  await pool.query(
    "UPDATE inspections SET status = $1, updated_at = now() WHERE id = $2",
    [newStatus, id]
  );

  res.status(201).json(result.rows[0]);
});

// GET /api/inspections/:id/report — download PDF report
router.get("/:id/report", requireAuth, async (req: AuthRequest, res: Response) => {
  const { generateReport } = await import("../services/reportGenerator");
  const pdf = await generateReport(String(req.params.id));
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="inspection-${req.params.id}.pdf"`
  );
  res.send(pdf);
});

export default router;
