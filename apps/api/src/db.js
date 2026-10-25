import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "../../..");
export const dataDir = path.join(repoRoot, "data");
export const dbPath = path.join(dataDir, "shop.sqlite");
export const publicDir = path.join(here, "../public");
export const backupPath = path.join(publicDir, "backups", "shop.sqlite");
export const invoiceDir = path.join(dataDir, "invoices");
export const labelDir = path.join(dataDir, "labels");

export function hashPassword(password) {
  return createHash("sha256").update(password).digest("hex");
}

const products = [
  ["widget", "Widget", "The one you meant when the sentence ran out of nouns.", 1250, 40],
  ["gadget", "Gadget", "A pocketful of moving parts and no instruction leaflet.", 2400, 18],
  ["gizmo", "Gizmo", "Turns, clicks, and refuses to explain itself.", 1899, 25],
  ["doohickey", "Doohickey", "Fits the gap the last part left behind.", 750, 60],
  ["thingamajig", "Thingamajig", "Heavier than it looks. The postman complained.", 3200, 8],
  ["thingamabob", "Thingamabob", "Same family as the thingamajig, worse manners.", 2750, 11],
  ["whatchamacallit", "Whatchamacallit", "You already know which one.", 990, 33],
  ["doodad", "Doodad", "Desk clutter with a catalogue number.", 450, 80],
  ["whatsit", "Whatsit", "Ask for it by pointing. We will still get it wrong.", 1600, 14],
  ["doofer", "Doofer", "Bought to do for now. Still here three years later.", 2100, 9],
  ["oojamaflip", "Oojamaflip", "The large one. Mind the corners.", 5400, 4],
  ["thingummy", "Thingummy", "Useful if you already know which end is up.", 870, 27],
  ["thingummyjig", "Thingummyjig", "The thingummy, with an extra jig.", 1330, 16],
  ["dingus", "Dingus", "American cousin. Same mystery, louder box.", 640, 22],
  ["doodah", "Doodah", "Comes in a tin. The tin is half the point.", 4100, 6],
  ["doobry", "Doobry", "What you were holding a moment ago.", 1550, 19],
  ["gewgaw", "Gewgaw", "Shiny enough to distract a visiting uncle.", 2200, 13],
  ["whatnot", "Whatnot", "Sold singly, despite the name.", 300, 100],
  ["dojigger", "Dojigger", "For the job the doohickey would not take.", 1780, 12],
  ["gubbins", "Gubbins", "The bits from the bottom of the drawer, sorted and priced.", 960, 45],
  ["wotsit", "Wotsit", "Not the crisp. Do not eat it.", 1120, 30],
  ["bobbin", "Bobbin", "Wound once, labelled twice, explained never.", 680, 50],
  ["doofab", "Doofab", "Our own name for the thing the dictionary declined.", 3600, 7],
  ["bobbit", "Bobbit", "Smaller than a bobbin and twice as argumentative.", 845, 28],
];

export function openDatabase() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(invoiceDir, { recursive: true });
  fs.mkdirSync(labelDir, { recursive: true });
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = OFF");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      preferences TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price_pence INTEGER NOT NULL,
      stock INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY,
      product_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS baskets (
      id INTEGER PRIMARY KEY,
      user_id INTEGER UNIQUE NOT NULL
    );
    CREATE TABLE IF NOT EXISTS basket_items (
      id INTEGER PRIMARY KEY,
      basket_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      UNIQUE (basket_id, product_id)
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      total_pence INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price_pence INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      percent_off INTEGER NOT NULL
    );
  `);

  const count = db.prepare("SELECT COUNT(*) AS n FROM products").get().n;
  if (count === 0) seed(db);
  publishBackup(db);
  return db;
}

function seed(db) {
  const now = new Date().toISOString();
  const insertUser = db.prepare(
    `INSERT INTO users (email, password_hash, name, address, role, preferences, created_at)
     VALUES (?, ?, ?, ?, ?, '{}', ?)`
  );
  const ada = insertUser.run(
    "ada@widgetshop.test",
    "2ff3612f5369cf53a9ba1dd45797150e22e916d03c609aa17a680709ad42c44e",
    "Ada Pell",
    "14 Lantern Walk, Hebden Bridge",
    "customer",
    now
  );
  const nigel = insertUser.run(
    "nigel@widgetshop.test",
    "020f0fef6dc7b7dc7693bc9d7220f98312f0138aa01a0fdddd462beae54bf94f",
    "Nigel Crowe",
    "Stockroom, Widget Shop, Halifax",
    "staff",
    now
  );

  const insertProduct = db.prepare(
    `INSERT INTO products (slug, name, description, price_pence, stock) VALUES (?, ?, ?, ?, ?)`
  );
  for (const product of products) insertProduct.run(...product);

  const insertReview = db.prepare(
    `INSERT INTO reviews (product_id, user_id, body, created_at) VALUES (?, ?, ?, ?)`
  );
  insertReview.run(1, ada.lastInsertRowid, "Does the job when the proper name will not come to mind.", now);
  insertReview.run(22, ada.lastInsertRowid, "Smaller than the catalogue sketch, and better for it.", now);
  insertReview.run(11, nigel.lastInsertRowid, "Arrived in a plain box. The neighbours are still asking what it is.", now);

  const insertOrder = db.prepare(
    `INSERT INTO orders (user_id, status, total_pence, created_at) VALUES (?, 'placed', ?, ?)`
  );
  const insertItem = db.prepare(
    `INSERT INTO order_items (order_id, product_id, quantity, price_pence) VALUES (?, ?, ?, ?)`
  );
  const first = insertOrder.run(ada.lastInsertRowid, 1899, now);
  insertItem.run(first.lastInsertRowid, 3, 1, 1899);
  const second = insertOrder.run(nigel.lastInsertRowid, 2100, now);
  insertItem.run(second.lastInsertRowid, 10, 1, 2100);

  db.prepare("INSERT INTO coupons (code, percent_off) VALUES ('WELCOME10', 10)").run();

  fs.writeFileSync(
    path.join(invoiceDir, "1001.txt"),
    "Widget Shop\nInvoice 1001\nAda Pell, 14 Lantern Walk, Hebden Bridge\n1 × Gizmo\n£18.99\n"
  );
}

function publishBackup(db) {
  db.pragma("wal_checkpoint(TRUNCATE)");
  fs.copyFileSync(dbPath, backupPath);
}

export function ensureBasket(db, userId) {
  db.prepare("INSERT OR IGNORE INTO baskets (user_id) VALUES (?)").run(userId);
  return db.prepare("SELECT * FROM baskets WHERE user_id = ?").get(userId);
}
