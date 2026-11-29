import { Router, Response, NextFunction } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4, validate as uuidValidate } from "uuid";
import sharp from "sharp";
import pool from "../db/pool";
import { requireAuth, requireRole, AuthRequest } from "../middleware/auth";
import { runPipeline } from "../services/pipeline";
import { logAudit } from "../services/auditLog";

function validateUUID(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!uuidValidate(req.params.id)) {
    res.status(400).json({ error: "Invalid inspection ID format" });
    return;
  }
  next();
}

// Known image magic byte signatures
const IMAGE_MAGIC: Array<{ bytes: number[]; mask?: number[] }> = [
  { bytes: [0xFF, 0xD8, 0xFF] },                           // JPEG
  { bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] }, // PNG
  { bytes: [0x52, 0x49, 0x46, 0x46] },                     // WEBP (RIFF header)
  { bytes: [0x47, 0x49, 0x46] },                            // GIF
  { bytes: [0x49, 0x49, 0x2A, 0x00] },                     // TIFF LE
  { bytes: [0x4D, 0x4D, 0x00, 0x2A] },                     // TIFF BE
  { bytes: [0xFF, 0x0A] },                                  // JPEG XL (bare codestream)
  { bytes: [0x00, 0x00, 0x00, 0x0C, 0x4A, 0x58, 0x4C, 0x20] }, // JPEG XL (ISO container)
];

function isKnownImageMagic(buf: Buffer): boolean {
  return IMAGE_MAGIC.some(({ bytes }) =>
    bytes.every((b, i) => buf[i] === b)
  );
}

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
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: "image file is required" });
        return;
      }

      // Magic-byte validation — client-controlled mimetype/filename cannot be trusted
      const header = Buffer.alloc(12);
      const fd = fs.openSync(req.file.path, "r");
      fs.readSync(fd, header, 0, 12, 0);
      fs.closeSync(fd);

      if (!isKnownImageMagic(header)) {
        fs.unlinkSync(req.file.path);
        res.status(400).json({ error: "File does not appear to be a valid image" });
        return;
      }

      const { product_name, product_category, barcode, notes } = req.body;

      if (notes && typeof notes === "string" && notes.length > 2000) {
        fs.unlinkSync(req.file.path);
        res.status(400).json({ error: "notes must be 2000 characters or fewer" });
        return;
      }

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
      res.status(201).json({ inspectionId: id, status });

      await logAudit(req.officerId!, "UPLOAD", `inspection:${id}`, {
        product_name, product_category,
      }, req.ip || req.socket.remoteAddress);

      runPipeline(id, req.file.path).catch((err) =>
        console.error("[pipeline] error for inspection %s:", id, err)
      );
    } catch (err) {
      next(err);
    }
  }
);

router.get("/", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page || "1")) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(String(req.query.pageSize || "20")) || 20));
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

    res.json({
      data: rows.rows,
      total: parseInt(countRow.rows[0].count),
      page,
      pageSize,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", requireAuth, validateUUID, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const [inspection, declarations, ruleResults, auditRows] = await Promise.all([
      pool.query("SELECT * FROM inspections WHERE id = $1", [id]),
      pool.query(
        "SELECT * FROM declarations WHERE inspection_id = $1 ORDER BY created_at",
        [id]
      ),
      pool.query(
        "SELECT * FROM rule_results WHERE inspection_id = $1 ORDER BY created_at",
        [id]
      ),
      pool.query(
        `SELECT a.action, a.created_at as timestamp, o.name as actor
         FROM audit_logs a
         LEFT JOIN officers o ON o.id = a.officer_id
         WHERE a.resource = $1
         ORDER BY a.created_at ASC`,
        [`inspection:${id}`]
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
      auditLog: auditRows.rows,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id/image", requireAuth, validateUUID, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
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
    const ext = path.extname(image_path).toLowerCase();
    if (ext === ".jxl") {
      // JXL not supported by browsers — convert to JPEG on the fly
      const buffer = await sharp(image_path).jpeg({ quality: 90 }).toBuffer();
      res.setHeader("Content-Type", "image/jpeg");
      res.send(buffer);
      return;
    }
    res.sendFile(path.resolve(image_path));
  } catch (err) {
    next(err);
  }
});

// Only supervisors and admins can perform reviews — prevents officers from self-approving
router.post("/:id/review", requireAuth, requireRole("supervisor", "admin"), validateUUID, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { decision, note } = req.body;

    if (!["accepted", "rejected"].includes(decision)) {
      res.status(400).json({ error: "decision must be 'accepted' or 'rejected'" });
      return;
    }

    // Verify inspection exists before inserting review
    const existing = await pool.query("SELECT id FROM inspections WHERE id = $1", [id]);
    if (!existing.rows[0]) {
      res.status(404).json({ error: "Inspection not found" });
      return;
    }

    const result = await pool.query(
      `INSERT INTO officer_reviews (inspection_id, officer_id, decision, note)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, req.officerId, decision, note || null]
    );

    // accepted → compliant, rejected → non_compliant
    const newStatus = decision === "accepted" ? "compliant" : "non_compliant";
    await pool.query(
      "UPDATE inspections SET status = $1, updated_at = now() WHERE id = $2",
      [newStatus, id]
    );

    await logAudit(req.officerId!, "REVIEW", `inspection:${id}`, { decision, note }, req.ip || req.socket.remoteAddress);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get("/:id/report", requireAuth, validateUUID, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { generateReport } = await import("../services/reportGenerator");
    const pdf = await generateReport(String(req.params.id));

    await logAudit(req.officerId!, "EXPORT", `inspection:${req.params.id}`, {}, req.ip || req.socket.remoteAddress);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="inspection-${req.params.id}.pdf"`
    );
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

export default router;
