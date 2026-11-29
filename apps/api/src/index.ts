import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pool from "./db/pool";
import authRouter from "./routes/auth";
import inspectionsRouter from "./routes/inspections";
import analyticsRouter from "./routes/analytics";
import adminRouter from "./routes/admin";

const app = express();
const PORT = process.env.PORT || 4000;

// Trust one level of reverse proxy so req.ip gives the real client IP in audit logs
app.set("trust proxy", 1);

// Security headers — mandatory for government deployment
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false, // relaxed for image serving
}));

// HTTPS redirect in production
if (process.env.NODE_ENV === "production") {
  app.use((req, res, next) => {
    if (req.headers["x-forwarded-proto"] !== "https") {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

// Global rate limit — 100 requests per minute per IP
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again later" },
});
app.use(globalLimiter);

// Stricter limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication attempts" },
});
app.use("/api/auth", authLimiter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/inspections", inspectionsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/admin", adminRouter);

// Global error handler — never expose stack traces
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[api] unhandled error:", err.message);
  res.status(500).json({ error: "Internal server error" });
});

// Startup: validate critical env vars and purge expired sessions
async function startup() {
  if (!process.env.DATABASE_URL) {
    console.error("[startup] FATAL: DATABASE_URL is not set");
    process.exit(1);
  }
  if (!process.env.LLM_API_KEY && !process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) {
    console.warn("[startup] WARNING: No LLM key set (LLM_API_KEY / GROQ_API_KEY / GEMINI_API_KEY) — using heuristic fallback");
  }

  // Purge expired/revoked sessions older than 24h
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM sessions WHERE (expires_at < now() OR revoked = true) AND created_at < now() - interval '24 hours'`
    );
    if (rowCount && rowCount > 0) console.log(`[startup] purged ${rowCount} stale sessions`);
  } catch (e) {
    console.warn("[startup] session cleanup skipped:", e);
  }
}

startup().then(() => {
  app.listen(PORT, () => {
    console.log(`[api] listening on http://localhost:${PORT}`);
  });
});
