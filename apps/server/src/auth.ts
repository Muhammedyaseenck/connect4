import { Router, json } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Store } from "./store";

const NAME_RE = /^[A-Za-z0-9_ -]{2,16}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error("JWT_SECRET is missing or too short in apps/server/.env");
  return s;
}

export function signToken(user: { id: string; username: string }): string {
  return jwt.sign({ sub: user.id, username: user.username }, secret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): { sub: string; username: string } | null {
  try {
    return jwt.verify(token, secret()) as { sub: string; username: string };
  } catch {
    return null;
  }
}

export function authRouter(store: Store) {
  secret(); // fail at startup, not at the first login
  const router = Router();
  router.use(json());

  router.post("/register", async (req, res) => {
    const email = String(req.body?.email ?? "").trim();
    const username = String(req.body?.username ?? "").trim();
    const password = String(req.body?.password ?? "");

    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Enter a valid email address" });
    if (!NAME_RE.test(username))
      return res.status(400).json({ error: "Username: 2-16 characters, letters, numbers, space, _ or -" });
    if (password.length < 8 || password.length > 72)
      return res.status(400).json({ error: "Password must be 8 to 72 characters" });

    try {
      const user = await store.createUser(email, username, await bcrypt.hash(password, 10));
      await store.getOrCreate(username); // creates the rating row
      res.json({ token: signToken(user), username: user.username });
    } catch (e) {
      const m = (e as Error).message;
      if (m === "EMAIL_TAKEN") return res.status(409).json({ error: "That email is already registered" });
      if (m === "NAME_TAKEN") return res.status(409).json({ error: "That username is taken" });
      console.error(e);
      res.status(500).json({ error: "Server error, try again" });
    }
  });

  router.post("/login", async (req, res) => {
    const email = String(req.body?.email ?? "").trim();
    const password = String(req.body?.password ?? "");
    try {
      const user = await store.findUserByEmail(email);
      // same message for both failures, so attackers can't learn which emails exist
      if (!user || !(await bcrypt.compare(password, user.passwordHash)))
        return res.status(401).json({ error: "Wrong email or password" });
      res.json({ token: signToken(user), username: user.username });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Server error, try again" });
    }
  });

  return router;
}