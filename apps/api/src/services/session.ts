import crypto from "crypto";
import pool from "../db/pool";

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  officerId: string,
  userAgent?: string,
  ipAddress?: string
): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 hours

  await pool.query(
    `INSERT INTO sessions (officer_id, token_hash, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5)`,
    [officerId, tokenHash, expiresAt, userAgent || null, ipAddress || null]
  );

  return token;
}

export async function validateSession(token: string) {
  const tokenHash = hashToken(token);

  const result = await pool.query(
    `SELECT s.officer_id, s.expires_at, s.revoked,
            o.id, o.name, o.email, o.role, o.is_active, o.department_id
     FROM sessions s
     JOIN officers o ON o.id = s.officer_id
     WHERE s.token_hash = $1`,
    [tokenHash]
  );

  const row = result.rows[0];
  if (!row) return null;
  if (row.revoked) return null;
  if (new Date(row.expires_at) < new Date()) return null;
  if (!row.is_active) return null;

  return {
    officerId: row.officer_id,
    officer: {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      departmentId: row.department_id,
    },
  };
}

export async function revokeSession(token: string): Promise<void> {
  const tokenHash = hashToken(token);
  await pool.query(
    "UPDATE sessions SET revoked = true WHERE token_hash = $1",
    [tokenHash]
  );
}
