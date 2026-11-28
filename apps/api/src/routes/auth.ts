import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db/pool";
import type { LoginRequest, LoginResponse } from "@arc-minds/shared-types";

const router = Router();

// POST /api/auth/login
router.post("/login", async (req: Request, res: Response) => {
  const { email, password }: LoginRequest = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "email and password are required" });
    return;
  }

  const result = await pool.query(
    "SELECT id, name, email, password_hash FROM officers WHERE email = $1",
    [email]
  );

  const officer = result.rows[0];
  if (!officer || !(await bcrypt.compare(password, officer.password_hash))) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = jwt.sign({ sub: officer.id }, process.env.JWT_SECRET!, {
    expiresIn: "8h",
  });

  const body: LoginResponse = {
    token,
    officer: { id: officer.id, name: officer.name, email: officer.email },
  };
  res.json(body);
});

// POST /api/auth/register (dev only — remove or gate behind admin in prod)
router.post("/register", async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400).json({ error: "name, email, and password are required" });
    return;
  }

  const hash = await bcrypt.hash(password, 12);

  try {
    const result = await pool.query(
      "INSERT INTO officers (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email, hash]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(409).json({ error: "Email already registered" });
      return;
    }
    throw err;
  }
});

export default router;
