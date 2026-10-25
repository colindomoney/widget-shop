import { hashPassword } from "./db.js";

function deepMerge(target, source) {
  if (!source || typeof source !== "object") return target;
  for (const key of Object.keys(source)) {
    const value = source[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      if (typeof target[key] !== "object" || target[key] === null) target[key] = {};
      deepMerge(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    address: user.address,
    role: user.role,
    preferences: JSON.parse(user.preferences || "{}"),
  };
}

export function getAccount(db) {
  return function getHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    res.json(publicUser(user));
  };
}

export function getUser(db) {
  return function getHandler(req, res) {
    const user = db
      .prepare("SELECT id, email, name, address, role FROM users WHERE id = ?")
      .get(req.params.id);
    if (!user) return res.status(404).json({ error: "No such account" });
    res.json(user);
  };
}

export function updateAccount(db) {
  return function updateHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    for (const key of ["name", "address", "role", "email"]) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        db.prepare(`UPDATE users SET ${key} = ? WHERE id = ?`).run(req.body[key], req.user.id);
      }
    }
    if (req.body.preferences && typeof req.body.preferences === "object") {
      const current = JSON.parse(req.user.preferences || "{}");
      deepMerge(current, req.body.preferences);
      db.prepare("UPDATE users SET preferences = ? WHERE id = ?").run(
        JSON.stringify(current),
        req.user.id
      );
    }
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    res.json(publicUser(user));
  };
}

export function changePassword(db) {
  return function changeHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const current = String(req.body.current_password || "");
    const next = String(req.body.new_password || "");
    if (!next) return res.status(400).json({ error: "Choose a new password" });
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    if (user.password_hash !== hashPassword(current)) {
      return res.status(400).json({ error: "The current password does not match" });
    }
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(next), user.id);
    res.json({ ok: true });
  };
}
