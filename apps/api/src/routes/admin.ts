import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import pool from "../db/pool";
import { requireAuth, requireRole, AuthRequest } from "../middleware/auth";
import { logAudit } from "../services/auditLog";

const router = Router();

router.use(requireAuth, requireRole("admin", "supervisor"));

router.get("/officers", async (_req: AuthRequest, res: Response) => {
  const result = await pool.query(`
    SELECT o.id, o.name, o.email, o.role, o.is_active, o.last_login, o.created_at,
           d.name as department_name, d.state as department_state
    FROM officers o
    LEFT JOIN departments d ON d.id = o.department_id
    ORDER BY o.created_at DESC
  `);
  res.json(result.rows);
});

router.post("/officers", requireRole("admin"), async (req: AuthRequest, res: Response) => {
  const { name, email, password, role = "officer", departmentId } = req.body;

  if (!name || !email || !password) {
    res.status(400).json({ error: "name, email, and password are required" });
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
  }, req.socket.remoteAddress);

  res.status(201).json(result.rows[0]);
});

router.patch("/officers/:id", requireRole("admin"), async (req: AuthRequest, res: Response) => {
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

  await logAudit(req.officerId!, "OFFICER_UPDATED", `officer:${id}`, req.body, req.socket.remoteAddress);

  res.json(result.rows[0]);
});

router.get("/departments", async (_req: AuthRequest, res: Response) => {
  const result = await pool.query(
    "SELECT * FROM departments ORDER BY state, name"
  );
  res.json(result.rows);
});

router.post("/departments", requireRole("admin"), async (req: AuthRequest, res: Response) => {
  const { name, state } = req.body;
  if (!name || !state) {
    res.status(400).json({ error: "name and state are required" });
    return;
  }

  const result = await pool.query(
    "INSERT INTO departments (name, state) VALUES ($1, $2) RETURNING *",
    [name, state]
  );
  res.status(201).json(result.rows[0]);
});

export default router;
