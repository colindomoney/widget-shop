export function listProducts(db) {
  return function listHandler(req, res, next) {
    const q = req.query.q;
    if (q === undefined) {
      return res.json(db.prepare("SELECT * FROM products ORDER BY id").all());
    }
    const sql = `SELECT * FROM products WHERE name LIKE '%${q}%' OR description LIKE '%${q}%' ORDER BY id`;
    try {
      res.json(db.prepare(sql).all());
    } catch (err) {
      err.query = sql;
      next(err);
    }
  };
}

export function getProduct(db) {
  return function getHandler(req, res) {
    const product = db.prepare("SELECT * FROM products WHERE slug = ?").get(req.params.slug);
    if (!product) return res.status(404).json({ error: "No such product" });
    res.json(product);
  };
}

export async function productStock(req, res) {
  const response = await fetch(`http://127.0.0.1:8000/stock/${req.params.id}`);
  const data = await response.json();
  res.status(response.status).json(data);
}

export async function importPicture(req, res) {
  const response = await fetch("http://127.0.0.1:8000/import-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product_id: Number(req.params.id), url: req.body.url }),
  });
  const data = await response.json();
  res.status(response.status).json(data);
}

export function searchPage(db) {
  return function searchHandler(req, res, next) {
    const q = String(req.query.q ?? "");
    let rows = [];
    if (q !== "") {
      const sql = `SELECT id, slug, name, description, price_pence FROM products WHERE name LIKE '%${q}%' OR description LIKE '%${q}%' ORDER BY id`;
      try {
        rows = db.prepare(sql).all();
      } catch (err) {
        err.query = sql;
        return next(err);
      }
    }
    const items = rows
      .map(
        (row) =>
          `<li><a href="/product/${row.slug}">${row.name}</a> — £${(row.price_pence / 100).toFixed(2)}<br>${row.description}</li>`
      )
      .join("");
    res.type("html").send(`<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <title>Search — Widget Shop</title>
  <style>
    body { margin: 0; background: #f3efe4; color: #221c16; font-family: "Avenir Next", "Segoe UI", sans-serif; }
    main { max-width: 40rem; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
    a { color: #8d5a2b; }
    h1 { font-family: Palatino, Georgia, serif; font-weight: 500; }
    form { display: flex; gap: 0.5rem; margin: 1rem 0 2rem; }
    input { flex: 1; padding: 0.55rem 0.7rem; border: 1px solid #d9d0c1; background: #fffaf2; }
    button { background: #221c16; color: #f3efe4; border: 0; padding: 0.55rem 0.9rem; }
    li { margin: 0 0 1rem; }
  </style>
</head>
<body>
  <main>
    <p><a href="/">Widget Shop</a></p>
    <h1>Results for ${q}</h1>
    <form action="/search" method="get">
      <input name="q" value="${q}" placeholder="Search the catalogue">
      <button>Search</button>
    </form>
    <ul>${items || "<li>Nothing under that name.</li>"}</ul>
  </main>
</body>
</html>`);
  };
}
