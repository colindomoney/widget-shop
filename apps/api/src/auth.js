import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { API_TOKEN_SECRET } from "./config.js";
import { hashPassword } from "./db.js";

export function resetToken(user) {
  return createHash("sha256").update(`${user.id}:${user.email}:widget-shop-reset`).digest("hex");
}

export function signApiToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, API_TOKEN_SECRET, {
    expiresIn: "7d",
  });
}

export function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function setSessionCookie(res, sessionId) {
  res.append("Set-Cookie", `sid=${sessionId}; Path=/`);
}

function startSession(db, res, user) {
  const sessionId = randomBytes(16).toString("hex");
  db.prepare("INSERT INTO sessions (id, user_id, created_at) VALUES (?, ?, ?)").run(
    sessionId,
    user.id,
    new Date().toISOString()
  );
  setSessionCookie(res, sessionId);
  return signApiToken(user);
}

export function attachUser(db) {
  return function attachUserMiddleware(req, _res, next) {
    const sid = readCookie(req, "sid");
    if (sid) {
      const row = db
        .prepare(
          `SELECT users.* FROM sessions
           JOIN users ON users.id = sessions.user_id
           WHERE sessions.id = ?`
        )
        .get(sid);
      if (row) req.user = row;
    }
    if (!req.user) {
      const header = req.headers.authorization || "";
      const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : null;
      const token = bearer || (typeof req.query.access_token === "string" ? req.query.access_token : null);
      if (token) {
        try {
          const payload = jwt.verify(token, API_TOKEN_SECRET);
          const row = db.prepare("SELECT * FROM users WHERE id = ?").get(payload.sub);
          if (row) req.user = row;
        } catch {
          req.user = null;
        }
      }
    }
    next();
  };
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    address: user.address,
    role: user.role,
  };
}

function wantsJson(req) {
  return req.is("application/json");
}

function fail(req, res, status, message) {
  if (wantsJson(req)) return res.status(status).json({ error: message });
  return res
    .status(status)
    .type("html")
    .send(`<!DOCTYPE html><html lang="en-GB"><meta charset="utf-8"><title>Sign in — Widget Shop</title>
      <body style="font-family: Georgia, serif; background:#f3efe4; color:#221c16; padding:2rem">
      <p>${message}</p><p><a href="/login">Back to sign in</a></p></body></html>`);
}

export function register(db) {
  return function registerHandler(req, res) {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const name = String(req.body.name || "").trim();
    const address = String(req.body.address || "").trim();
    if (!email || !password || !name) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    try {
      const result = db
        .prepare(
          `INSERT INTO users (email, password_hash, name, address, role, preferences, created_at)
           VALUES (?, ?, ?, ?, 'customer', '{}', ?)`
        )
        .run(email, hashPassword(password), name, address, new Date().toISOString());
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid);
      const accessToken = startSession(db, res, user);
      res.status(201).json({ user: publicUser(user), access_token: accessToken });
    } catch (err) {
      if (String(err.message).includes("UNIQUE")) {
        return res.status(409).json({ error: "That email is already registered" });
      }
      throw err;
    }
  };
}

export function login(db) {
  return function loginHandler(req, res) {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user) return fail(req, res, 401, "No account with that email");
    if (user.password_hash !== hashPassword(password)) {
      return fail(req, res, 401, "That password does not match");
    }
    const accessToken = startSession(db, res, user);
    const next = typeof req.body.next === "string" && req.body.next ? req.body.next : "/";
    if (wantsJson(req)) return res.json({ user: publicUser(user), access_token: accessToken, redirect: next });
    return res.redirect(next);
  };
}

export function logout(db) {
  return function logoutHandler(req, res) {
    const sid = readCookie(req, "sid");
    if (sid) db.prepare("DELETE FROM sessions WHERE id = ?").run(sid);
    res.append("Set-Cookie", "sid=; Path=/; Max-Age=0");
    res.json({ ok: true });
  };
}

export function forgotPassword(db) {
  return function forgotHandler(req, res) {
    const email = String(req.body.email || "").trim().toLowerCase();
    db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    res.json({ message: "If that email is registered, reset instructions have been recorded." });
  };
}

export function resetPassword(db) {
  return function resetHandler(req, res) {
    const email = String(req.body.email || "").trim().toLowerCase();
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user || !password || token !== resetToken(user)) {
      return res.status(400).json({ error: "That reset link is not valid" });
    }
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), user.id);
    res.json({ ok: true });
  };
}
