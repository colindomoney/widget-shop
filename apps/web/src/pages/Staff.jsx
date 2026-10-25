import { useEffect, useState } from "react";
import { api, pounds } from "../api.js";
import { useShop } from "../App.jsx";

export function StaffPage() {
  const { user, ready } = useShop();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setOrders(await api("/api/staff/orders"));
  }

  useEffect(() => {
    if (user?.role !== "staff") return;
    load().catch((err) => setError(err.message));
  }, [user]);

  async function cancel(id) {
    setError("");
    try {
      await api(`/api/staff/orders/${id}/cancel`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    setError("");
    try {
      await api(`/api/staff/orders/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function fetchPicture(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const form = new FormData(event.target);
    try {
      const result = await api(`/api/products/${form.get("product_id")}/picture`, {
        method: "POST",
        body: { url: form.get("url") },
      });
      setNotice(`Saved ${result.bytes} bytes.`);
    } catch (err) {
      setError(err.message);
    }
  }

  if (ready && user?.role !== "staff") return <p>The stockroom is for staff.</p>;
  if (!user) return null;

  return (
    <>
      <h1>Stockroom</h1>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr><th>Order</th><th>Buyer</th><th>Status</th><th>Total</th><th></th></tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>#{order.id}</td>
              <td>{order.buyer_name}<br /><span className="muted">{order.email}</span></td>
              <td>{order.status}</td>
              <td>{pounds(order.total_pence)}</td>
              <td className="row">
                <button className="quiet" type="button" onClick={() => cancel(order.id)}>Cancel</button>
                <button className="quiet" type="button" onClick={() => remove(order.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Pull a supplier photograph</h2>
      <form onSubmit={fetchPicture} className="narrow">
        <label>Product id <input name="product_id" required /></label>
        <label>Photograph URL <input name="url" type="url" required /></label>
        <button type="submit">Fetch</button>
      </form>
      {notice && <p>{notice}</p>}
    </>
  );
}
