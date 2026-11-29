import "dotenv/config";
import crypto from "crypto";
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

// Attach a unique request ID to every request for log correlation
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  const id = crypto.randomUUID();
  res.setHeader("X-Request-Id", id);
  (req as express.Request & { requestId: string }).requestId = id;
  next();
});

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

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "error", detail: "database unavailable" });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/inspections", inspectionsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/admin", adminRouter);

// Global error handler — never expose stack traces
app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const rid = (req as express.Request & { requestId?: string }).requestId ?? "unknown";
  console.error(`[api] unhandled error [${rid}]:`, err.message);
  res.status(500).json({ error: "Internal server error", requestId: rid });
});

// Startup: validate critical env vars, probe DB, and purge expired sessions
async function startup() {
  const missing: string[] = [];
  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL");
  if (!process.env.SESSION_SECRET && !process.env.JWT_SECRET) missing.push("SESSION_SECRET (or JWT_SECRET)");
  if (process.env.NODE_ENV === "production" && !process.env.CORS_ORIGIN) missing.push("CORS_ORIGIN");
  if (missing.length > 0) {
    console.error("[startup] FATAL: missing required env vars:", missing.join(", "));
    process.exit(1);
  }

  if (!process.env.LLM_API_KEY && !process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) {
    console.warn("[startup] WARNING: No LLM key set — using heuristic fallback");
  }

  // Verify DB is reachable before accepting traffic
  try {
    await pool.query("SELECT 1");
    console.log("[startup] database connection OK");
  } catch (e) {
    console.error("[startup] FATAL: cannot connect to database:", e);
    process.exit(1);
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

const server = app.listen(0); // start after startup resolves

startup()
  .then(() => {
    server.listen(PORT);
    console.log(`[api] listening on http://localhost:${PORT}`);
  })
  .catch((err) => {
    console.error("[startup] unexpected error:", err);
    process.exit(1);
  });

// Graceful shutdown — drain in-flight requests before exiting
function shutdown(signal: string) {
  console.log(`[api] ${signal} received, shutting down gracefully`);
  server.close(() => {
    pool.end().then(() => {
      console.log("[api] shutdown complete");
      process.exit(0);
    });
  });
  setTimeout(() => {
    console.error("[api] forceful shutdown after timeout");
    process.exit(1);
  }, 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
