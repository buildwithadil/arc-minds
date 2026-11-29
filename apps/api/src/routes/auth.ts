import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import pool from "../db/pool";
import { createSession, revokeSession } from "../services/session";
import { logAudit } from "../services/auditLog";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: (process.env.NODE_ENV === "production" ? "strict" : "lax") as "strict" | "lax",
  maxAge: 8 * 60 * 60 * 1000,
  path: "/",
};

// Dummy hash used to burn bcrypt time when email is not found — prevents timing-based user enumeration
const DUMMY_HASH = "$2b$12$invalidhashfortimingnormalisationXXXXXXXXXXXXXXXXX";

router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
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
      // Burn bcrypt time to prevent user enumeration via timing
      await bcrypt.compare(String(password), DUMMY_HASH);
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
      }, req.ip || req.socket.remoteAddress);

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
      req.ip || req.socket.remoteAddress
    );

    await logAudit(officer.id, "LOGIN", `officer:${officer.id}`, {}, req.ip || req.socket.remoteAddress);

    res.cookie("arc_session", token, COOKIE_OPTIONS);
    res.json({
      officer: {
        id: officer.id,
        name: officer.name,
        email: officer.email,
        role: officer.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ officer: req.officer });
});

router.post("/logout", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.arc_session;
    if (token) {
      await revokeSession(token);
      await logAudit(
        req.officerId!,
        "LOGOUT",
        `officer:${req.officerId}`,
        {},
        req.ip || req.socket.remoteAddress
      );
    }
    res.clearCookie("arc_session", { path: "/" });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post("/change-password", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: "currentPassword and newPassword are required" });
      return;
    }
    if (String(newPassword).length < 8) {
      res.status(400).json({ error: "New password must be at least 8 characters" });
      return;
    }

    const result = await pool.query(
      "SELECT password_hash FROM officers WHERE id = $1",
      [req.officerId]
    );
    if (!result.rows[0]) {
      res.status(404).json({ error: "Officer not found" });
      return;
    }

    const valid = await bcrypt.compare(String(currentPassword), result.rows[0].password_hash);
    if (!valid) {
      res.status(401).json({ error: "Current password is incorrect" });
      return;
    }

    const newHash = await bcrypt.hash(String(newPassword), 12);
    await pool.query(
      "UPDATE officers SET password_hash = $1 WHERE id = $2",
      [newHash, req.officerId]
    );

    await logAudit(req.officerId!, "PASSWORD_CHANGED", `officer:${req.officerId}`, {}, req.ip || req.socket.remoteAddress);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
