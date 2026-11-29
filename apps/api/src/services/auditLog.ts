import pool from "../db/pool";

type AuditAction =
  | "LOGIN"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "UPLOAD"
  | "REVIEW"
  | "OVERRIDE"
  | "EXPORT"
  | "OFFICER_CREATED"
  | "OFFICER_UPDATED"
  | "SESSIONS_REVOKED"
  | "PASSWORD_CHANGED";

export async function logAudit(
  officerId: string | null,
  action: AuditAction,
  resource?: string,
  metadata?: Record<string, unknown>,
  ipAddress?: string
): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO audit_logs (officer_id, action, resource, metadata, ip_address)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        officerId || null,
        action,
        resource || null,
        metadata ? JSON.stringify(metadata) : null,
        ipAddress || null,
      ]
    );
  } catch {
    // audit log failure must never break the main flow
  }
}
