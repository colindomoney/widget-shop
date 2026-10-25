export function listReviews(db) {
  return function listHandler(req, res) {
    const product = db.prepare("SELECT id FROM products WHERE slug = ?").get(req.params.slug);
    if (!product) return res.status(404).json({ error: "No such product" });
    const reviews = db
      .prepare(
        `SELECT reviews.id, reviews.body, reviews.created_at, reviews.user_id, users.name
         FROM reviews JOIN users ON users.id = reviews.user_id
         WHERE reviews.product_id = ? ORDER BY reviews.id`
      )
      .all(product.id);
    res.json(reviews);
  };
}

export function addReview(db) {
  return function addHandler(req, res) {
    if (!req.user) return res.status(401).json({ error: "Sign in first" });
    const product = db.prepare("SELECT id FROM products WHERE slug = ?").get(req.params.slug);
    if (!product) return res.status(404).json({ error: "No such product" });
    const body = String(req.body.body || "").trim();
    if (!body) return res.status(400).json({ error: "Write a few words first" });
    const userId = req.body.user_id ? Number(req.body.user_id) : req.user.id;
    const result = db
      .prepare("INSERT INTO reviews (product_id, user_id, body, created_at) VALUES (?, ?, ?, ?)")
      .run(product.id, userId, body, new Date().toISOString());
    res.status(201).json({ id: result.lastInsertRowid });
  };
}
