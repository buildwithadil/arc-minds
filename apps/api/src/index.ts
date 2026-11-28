import "dotenv/config";
import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import inspectionsRouter from "./routes/inspections";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/inspections", inspectionsRouter);

// Global error handler — keeps stack traces out of responses
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`[api] listening on http://localhost:${PORT}`);
});
