import { ensureBasket } from "./db.js";

function view(db, userId) {
  const basket = ensureBasket(db, userId);
  const items = db
    .prepare(
      `SELECT basket_items.product_id, basket_items.quantity, products.slug, products.name,
              products.price_pence, products.description
       FROM basket_items JOIN products ON products.id = basket_items.product_id
       WHERE basket_items.basket_id = ?
       ORDER BY products.name`
    )
    .all(basket.id);
  return { items };
}

export function getBasket(db) {
  return function getHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    res.json(view(db, req.user.id));
  };
}

export function addItem(db) {
  return function addHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const productId = Number(req.body.product_id);
    const quantity = Number(req.body.quantity);
    if (!Number.isFinite(productId) || !Number.isFinite(quantity)) {
      return res.status(400).json({ error: "Product and quantity are required" });
    }
    const product = db.prepare("SELECT id FROM products WHERE id = ?").get(productId);
    if (!product) return res.status(404).json({ error: "No such product" });
    const basket = ensureBasket(db, req.user.id);
    db.prepare(
      `INSERT INTO basket_items (basket_id, product_id, quantity) VALUES (?, ?, ?)
       ON CONFLICT(basket_id, product_id) DO UPDATE SET quantity = excluded.quantity`
    ).run(basket.id, productId, quantity);
    res.json(view(db, req.user.id));
  };
}

export function removeItem(db) {
  return function removeHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const basket = ensureBasket(db, req.user.id);
    db.prepare("DELETE FROM basket_items WHERE basket_id = ? AND product_id = ?").run(
      basket.id,
      req.params.productId
    );
    res.json(view(db, req.user.id));
  };
}
