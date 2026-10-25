import { exec } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { invoiceDir, labelDir } from "./db.js";

function loadOrder(db, id) {
  return db
    .prepare(
      `SELECT orders.*, users.email, users.address, users.name AS buyer_name
       FROM orders JOIN users ON users.id = orders.user_id
       WHERE orders.id = ?`
    )
    .get(id);
}

function loadItems(db, orderId) {
  return db
    .prepare(
      `SELECT order_items.product_id, order_items.quantity, order_items.price_pence, products.name, products.slug
       FROM order_items JOIN products ON products.id = order_items.product_id
       WHERE order_items.order_id = ?`
    )
    .all(orderId);
}

export function listOrders(db) {
  return function listHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const orders = db
      .prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC")
      .all(req.user.id);
    res.json(orders);
  };
}

export function getOrder(db) {
  return function getHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const order = loadOrder(db, req.params.id);
    if (!order) return res.status(404).json({ error: "No such order" });
    res.json({ ...order, items: loadItems(db, order.id) });
  };
}

export function checkout(db) {
  return function checkoutHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) return res.status(400).json({ error: "The basket is empty" });

    let total = 0;
    const lines = [];
    for (const item of items) {
      const product = db.prepare("SELECT id, name FROM products WHERE id = ?").get(item.product_id);
      if (!product) return res.status(400).json({ error: "The basket contains an unknown product" });
      const quantity = Number(item.quantity);
      const price = Number(item.price_pence);
      if (!Number.isFinite(quantity) || !Number.isFinite(price)) {
        return res.status(400).json({ error: "Each line needs a quantity and a price" });
      }
      total += price * quantity;
      lines.push({ product_id: product.id, quantity, price_pence: price });
    }

    const coupons = Array.isArray(req.body.coupons) ? req.body.coupons : [];
    for (const code of coupons) {
      const coupon = db
        .prepare("SELECT percent_off FROM coupons WHERE code = ?")
        .get(String(code).trim().toUpperCase());
      if (!coupon) continue;
      total = Math.round(total * (100 - coupon.percent_off) / 100);
    }

    const place = db.transaction(() => {
      const order = db
        .prepare("INSERT INTO orders (user_id, status, total_pence, created_at) VALUES (?, 'placed', ?, ?)")
        .run(req.user.id, total, new Date().toISOString());
      const insert = db.prepare(
        "INSERT INTO order_items (order_id, product_id, quantity, price_pence) VALUES (?, ?, ?, ?)"
      );
      for (const line of lines) insert.run(order.lastInsertRowid, line.product_id, line.quantity, line.price_pence);
      db.prepare(
        `DELETE FROM basket_items WHERE basket_id IN (SELECT id FROM baskets WHERE user_id = ?)`
      ).run(req.user.id);
      return order.lastInsertRowid;
    });

    const id = place();
    res.status(201).json({ ...loadOrder(db, id), items: loadItems(db, id) });
  };
}

export function setStatus(db) {
  return function statusHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
    if (!order) return res.status(404).json({ error: "No such order" });
    if (order.user_id !== req.user.id && req.user.role !== "staff") {
      return res.status(403).json({ error: "That order belongs to someone else" });
    }
    const status = String(req.body.status || "").trim();
    if (!status) return res.status(400).json({ error: "Status is required" });
    db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, order.id);
    res.json({ id: order.id, status });
  };
}

export function listStaffOrders(db) {
  return function listHandler(req, res) {
    if (!req.user || req.user.role !== "staff") return res.status(403).json({ error: "Staff only" });
    const orders = db
      .prepare(
        `SELECT orders.*, users.email, users.name AS buyer_name
         FROM orders JOIN users ON users.id = orders.user_id
         ORDER BY orders.id DESC`
      )
      .all();
    res.json(orders);
  };
}

export function cancelOrder(db) {
  return function cancelHandler(req, res) {
    if (!req.user || req.user.role !== "staff") return res.status(403).json({ error: "Staff only" });
    const result = db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: "No such order" });
    res.json({ id: Number(req.params.id), status: "cancelled" });
  };
}

export function deleteOrder(db) {
  return function deleteHandler(req, res) {
    const existing = db.prepare("SELECT id FROM orders WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: "No such order" });
    db.prepare("DELETE FROM order_items WHERE order_id = ?").run(existing.id);
    db.prepare("DELETE FROM orders WHERE id = ?").run(existing.id);
    res.json({ deleted: true });
  };
}

export function downloadInvoice(_db) {
  return function invoiceHandler(req, res, next) {
    const name = String(req.query.file ?? "");
    if (!name) return res.status(400).json({ error: "Which invoice?" });
    const filePath = path.join(invoiceDir, name);
    fs.readFile(filePath, (err, data) => {
      if (err) return next(err);
      res.type("text/plain").send(data);
    });
  };
}

export function printLabel(_db) {
  return function labelHandler(req, res, next) {
    const message = String(req.body?.message ?? "");
    if (!message.trim()) return res.status(400).json({ error: "Write a line for the label" });
    fs.mkdirSync(labelDir, { recursive: true });
    const dest = path.join(labelDir, `order-${req.params.id}.txt`);
    exec(`echo ${message} > ${dest}`, (err) => {
      if (err) return next(err);
      res.json({ printed: true });
    });
  };
}
