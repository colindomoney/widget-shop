import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { getAccount, getUser, updateAccount, changePassword } from "./account.js";
import { attachUser, forgotPassword, login, logout, register, resetPassword } from "./auth.js";
import { addItem, getBasket, removeItem } from "./basket.js";
import { openDatabase, publicDir } from "./db.js";
import {
  cancelOrder,
  checkout,
  deleteOrder,
  downloadInvoice,
  getOrder,
  listOrders,
  listStaffOrders,
  printLabel,
  setStatus,
} from "./orders.js";
import { getProduct, importPicture, listProducts, productStock, searchPage } from "./products.js";
import { addReview, listReviews } from "./reviews.js";

const here = path.dirname(fileURLToPath(import.meta.url));

function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
}

function errorHandler(err, _req, res, _next) {
  const detail = [err.stack, err.query].filter(Boolean).join("\n\n");
  res.status(500).type("text/plain").send(detail);
}

export function createApp(db) {
  const app = express();
  app.use(corsMiddleware);
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(attachUser(db));

  app.get("/openapi.json", (_req, res) => {
    res.type("json").send(fs.readFileSync(path.join(here, "../openapi.json")));
  });
  app.get("/search", searchPage(db));

  app.post("/api/register", register(db));
  app.post("/api/login", login(db));
  app.post("/api/logout", logout(db));
  app.post("/api/account/forgot", forgotPassword(db));
  app.post("/api/account/reset", resetPassword(db));
  app.get("/api/account", getAccount(db));
  app.patch("/api/account", updateAccount(db));
  app.post("/api/account/password", changePassword(db));
  app.get("/api/users/:id", getUser(db));

  app.get("/api/products", listProducts(db));
  app.get("/api/products/:slug", getProduct(db));
  app.get("/api/products/:id/stock", productStock);
  app.post("/api/products/:id/picture", importPicture);
  app.get("/api/products/:slug/reviews", listReviews(db));
  app.post("/api/products/:slug/reviews", addReview(db));

  app.get("/api/basket", getBasket(db));
  app.post("/api/basket", addItem(db));
  app.delete("/api/basket/:productId", removeItem(db));

  app.post("/api/checkout", checkout(db));
  app.get("/api/orders", listOrders(db));
  app.get("/api/orders/:id", getOrder(db));
  app.patch("/api/orders/:id", setStatus(db));
  app.post("/api/orders/:id/label", printLabel(db));
  app.get("/api/invoices", downloadInvoice(db));

  app.get("/api/staff/orders", listStaffOrders(db));
  app.post("/api/staff/orders/:id/cancel", cancelOrder(db));
  app.delete("/api/staff/orders/:id", deleteOrder(db));

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  app.use(express.static(publicDir));
  app.use(errorHandler);
  return app;
}

const db = openDatabase();
const app = createApp(db);
app.listen(3000, "127.0.0.1", () => {
  console.log("Widget Shop API at http://127.0.0.1:3000");
});
