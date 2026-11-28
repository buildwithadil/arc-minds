import { Request, Response, NextFunction } from "express";
import { validateSession } from "../services/session";

export interface OfficerPayload {
  id: string;
  name: string;
  email: string;
  role: string;
  departmentId: string | null;
}

export interface AuthRequest extends Request {
  officer?: OfficerPayload;
  officerId?: string;
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.arc_session;

  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const session = await validateSession(token);
  if (!session) {
    res.clearCookie("arc_session");
    res.status(401).json({ error: "Session expired or invalid" });
    return;
  }

  req.officer = session.officer;
  req.officerId = session.officerId;
  next();
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.officer) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (!roles.includes(req.officer.role)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }
    next();
  };
}
