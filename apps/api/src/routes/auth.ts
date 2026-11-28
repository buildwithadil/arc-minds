import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import pool from "../db/pool";
import { createSession, revokeSession } from "../services/session";
import { logAudit } from "../services/auditLog";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  maxAge: 8 * 60 * 60 * 1000,
  path: "/",
};

router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const result = await pool.query(
    `SELECT id, name, email, password_hash, role, is_active, failed_attempts, locked_until
     FROM officers WHERE email = $1`,
    [String(email).toLowerCase().trim()]
  );

  const officer = result.rows[0];

  if (!officer) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  if (!officer.is_active) {
    res.status(403).json({ error: "Account is deactivated" });
    return;
  }

  if (officer.locked_until && new Date(officer.locked_until) > new Date()) {
    const minutesLeft = Math.ceil(
      (new Date(officer.locked_until).getTime() - Date.now()) / 60000
    );
    res.status(429).json({
      error: `Account locked. Try again in ${minutesLeft} minute(s)`,
    });
    return;
  }

  const passwordValid = await bcrypt.compare(password, officer.password_hash);

  if (!passwordValid) {
    const newAttempts = officer.failed_attempts + 1;
    const lockUntil = newAttempts >= 5
      ? new Date(Date.now() + 15 * 60 * 1000)
      : null;

    await pool.query(
      `UPDATE officers SET failed_attempts = $1, locked_until = $2 WHERE id = $3`,
      [newAttempts, lockUntil, officer.id]
    );

    await logAudit(officer.id, "LOGIN_FAILED", `officer:${officer.id}`, {
      attempts: newAttempts,
    }, req.socket.remoteAddress);

    if (lockUntil) {
      res.status(429).json({ error: "Too many failed attempts. Account locked for 15 minutes." });
    } else {
      res.status(401).json({ error: "Invalid email or password" });
    }
    return;
  }

  await pool.query(
    `UPDATE officers SET failed_attempts = 0, locked_until = NULL, last_login = now() WHERE id = $1`,
    [officer.id]
  );

  const token = await createSession(
    officer.id,
    req.headers["user-agent"],
    req.socket.remoteAddress
  );

  await logAudit(officer.id, "LOGIN", `officer:${officer.id}`, {}, req.socket.remoteAddress);

  res.cookie("arc_session", token, COOKIE_OPTIONS);
  res.json({
    officer: {
      id: officer.id,
      name: officer.name,
      email: officer.email,
      role: officer.role,
    },
  });
});

router.get("/me", requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ officer: req.officer });
});

router.post("/logout", requireAuth, async (req: AuthRequest, res: Response) => {
  const token = req.cookies?.arc_session;
  if (token) {
    await revokeSession(token);
    await logAudit(
      req.officerId!,
      "LOGOUT",
      `officer:${req.officerId}`,
      {},
      req.socket.remoteAddress
    );
  }
  res.clearCookie("arc_session", { path: "/" });
  res.json({ success: true });
});

export default router;
