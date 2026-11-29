import { Router, NextFunction, Response } from "express";
import pool from "../db/pool";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

router.get("/summary", requireAuth, async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const [summary, todayCount, pendingCount, avgProcessing] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'compliant') as compliant,
          COUNT(*) FILTER (WHERE status = 'non_compliant') as non_compliant,
          COUNT(*) FILTER (WHERE status = 'needs_review') as needs_review
        FROM inspections
      `),
      pool.query(`
        SELECT COUNT(*) as count FROM inspections
        WHERE created_at >= CURRENT_DATE
      `),
      pool.query(`
        SELECT COUNT(*) as count FROM inspections
        WHERE status IN ('needs_review', 'processing')
      `),
      pool.query(`
        SELECT AVG(processing_time_ms)::int as avg_ms FROM inspections
        WHERE processing_time_ms IS NOT NULL
      `),
    ]);

    const s = summary.rows[0];
    const total = parseInt(s.total) || 0;
    const compliant = parseInt(s.compliant) || 0;

    res.json({
      total,
      compliant,
      nonCompliant: parseInt(s.non_compliant) || 0,
      needsReview: parseInt(s.needs_review) || 0,
      complianceRate: total > 0 ? Math.round((compliant / total) * 100) : 0,
      todayCount: parseInt(todayCount.rows[0].count) || 0,
      pendingCount: parseInt(pendingCount.rows[0].count) || 0,
      avgProcessingMs: avgProcessing.rows[0].avg_ms || 0,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/trends", requireAuth, async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(`
      SELECT
        DATE(created_at) as date,
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'compliant') as compliant,
        COUNT(*) FILTER (WHERE status = 'non_compliant') as non_compliant
      FROM inspections
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    res.json(result.rows.map(r => ({
      date: r.date,
      total: parseInt(r.total),
      compliant: parseInt(r.compliant),
      nonCompliant: parseInt(r.non_compliant),
      complianceRate: parseInt(r.total) > 0
        ? Math.round((parseInt(r.compliant) / parseInt(r.total)) * 100)
        : 0,
    })));
  } catch (err) {
    next(err);
  }
});

router.get("/violations", requireAuth, async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(`
      SELECT rr.rule_id, rr.severity, COUNT(*) as count
      FROM rule_results rr
      WHERE rr.passed = false
      GROUP BY rr.rule_id, rr.severity
      ORDER BY count DESC
      LIMIT 10
    `);

    res.json(result.rows.map(r => ({
      ruleId: r.rule_id,
      severity: r.severity,
      count: parseInt(r.count),
    })));
  } catch (err) {
    next(err);
  }
});

export default router;
