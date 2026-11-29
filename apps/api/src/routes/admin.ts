import { Router, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { validate as uuidValidate } from "uuid";
import pool from "../db/pool";
import { requireAuth, requireRole, AuthRequest } from "../middleware/auth";
import { logAudit } from "../services/auditLog";

const router = Router();

router.use(requireAuth, requireRole("admin", "supervisor"));

function validateUUID(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!uuidValidate(req.params.id)) {
    res.status(400).json({ error: "Invalid officer ID format" });
    return;
  }
  next();
}

router.get("/officers", async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(`
      SELECT o.id, o.name, o.email, o.role, o.is_active, o.last_login, o.created_at,
             d.name as department_name, d.state as department_state
      FROM officers o
      LEFT JOIN departments d ON d.id = o.department_id
      ORDER BY o.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

router.post("/officers", requireRole("admin"), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role = "officer", departmentId } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: "name, email, and password are required" });
      return;
    }

    const validRoles = ["officer", "supervisor", "admin"];
    if (!validRoles.includes(role)) {
      res.status(400).json({ error: "role must be officer, supervisor, or admin" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO officers (name, email, password_hash, role, department_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role`,
      [name, email.toLowerCase().trim(), passwordHash, role, departmentId || null]
    );

    await logAudit(req.officerId!, "OFFICER_CREATED", `officer:${result.rows[0].id}`, {
      name, email, role,
    }, req.ip || req.socket.remoteAddress);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.patch("/officers/:id", requireRole("admin"), validateUUID, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { role, isActive, departmentId } = req.body;

    const updates: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (role !== undefined) { updates.push(`role = $${idx++}`); values.push(role); }
    if (isActive !== undefined) { updates.push(`is_active = $${idx++}`); values.push(isActive); }
    if (departmentId !== undefined) { updates.push(`department_id = $${idx++}`); values.push(departmentId || null); }

    if (!updates.length) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE officers SET ${updates.join(", ")} WHERE id = $${idx} RETURNING id, name, email, role, is_active`,
      values
    );

    if (!result.rows[0]) {
      res.status(404).json({ error: "Officer not found" });
      return;
    }

    await logAudit(req.officerId!, "OFFICER_UPDATED", `officer:${id}`, req.body, req.ip || req.socket.remoteAddress);

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get("/departments", async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(`
      SELECT d.*, COUNT(o.id)::int as officer_count
      FROM departments d
      LEFT JOIN officers o ON o.department_id = d.id
      GROUP BY d.id
      ORDER BY d.state, d.name
    `);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

router.post("/departments", requireRole("admin"), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, state } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ error: "name is required" });
      return;
    }

    const result = await pool.query(
      "INSERT INTO departments (name, state) VALUES ($1, $2) RETURNING *",
      [name.trim(), (state || "").trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get("/audit-logs", requireRole("admin"), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { from, to, officerId, action, format } = req.query;

    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (from) { conditions.push(`a.created_at >= $${idx++}`); values.push(from); }
    if (to) { conditions.push(`a.created_at <= $${idx++}`); values.push(to); }
    if (officerId) { conditions.push(`a.officer_id = $${idx++}`); values.push(officerId); }
    if (action) { conditions.push(`a.action = $${idx++}`); values.push(action); }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(`
      SELECT a.id, a.action, a.resource, a.metadata, a.ip_address, a.created_at,
             o.name as officer_name, o.email as officer_email, o.role as officer_role
      FROM audit_logs a
      LEFT JOIN officers o ON o.id = a.officer_id
      ${where}
      ORDER BY a.created_at DESC
      LIMIT 10000
    `, values);

    if (format === "csv") {
      const header = "timestamp,officer_name,officer_email,officer_role,action,resource,ip_address\n";
      const rows = result.rows.map((r) =>
        [r.created_at, r.officer_name, r.officer_email, r.officer_role, r.action, r.resource, r.ip_address]
          .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ).join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="arc-audit-${new Date().toISOString().slice(0,10)}.csv"`);
      res.send(header + rows);
      return;
    }

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

router.post("/officers/:id/invalidate-sessions", requireRole("admin"), validateUUID, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { rowCount } = await pool.query(
      "UPDATE sessions SET revoked = true WHERE officer_id = $1 AND revoked = false",
      [id]
    );
    await logAudit(req.officerId!, "SESSIONS_REVOKED", `officer:${id}`, { count: rowCount }, req.ip || req.socket.remoteAddress);
    res.json({ revoked: rowCount });
  } catch (err) {
    next(err);
  }
});

export default router;
