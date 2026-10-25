import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, pounds } from "../api.js";
import { useShop } from "../App.jsx";

export function OrdersPage() {
  const { user, ready } = useShop();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    api("/api/orders").then(setOrders).catch((err) => setError(err.message));
  }, [user]);

  if (ready && !user) return <p><Link to="/login?next=/orders">Sign in</Link> to see your orders.</p>;

  return (
    <>
      <h1>Your orders</h1>
      {error && <p className="error">{error}</p>}
      {orders.length === 0 ? <p className="muted">None yet.</p> : (
        <table>
          <thead><tr><th>Order</th><th>Status</th><th>Total</th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td><Link to={`/orders/${order.id}`}>#{order.id}</Link></td>
                <td>{order.status}</td>
                <td>{pounds(order.total_pence)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export function OrderPage() {
  const { id } = useParams();
  const { user, ready } = useShop();
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setOrder(await api(`/api/orders/${id}`));
  }

  useEffect(() => {
    if (!user) return;
    load().catch((err) => setError(err.message));
  }, [user, id]);

  async function markPaid() {
    setError("");
    try {
      await api(`/api/orders/${id}`, { method: "PATCH", body: { status: "paid" } });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function printLabel(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.target);
    try {
      await api(`/api/orders/${id}/label`, { method: "POST", body: { message: form.get("message") } });
      setMessage("Label sent to the printer.");
    } catch (err) {
      setError(err.message);
    }
  }

  if (ready && !user) return <p><Link to={`/login?next=/orders/${id}`}>Sign in</Link> to see this order.</p>;
  if (error && !order) return <p className="error">{error}</p>;
  if (!order) return <p className="muted">Fetching the order…</p>;

  return (
    <div className="narrow">
      <p className="muted"><Link to="/orders">Your orders</Link></p>
      <h1>Order #{order.id}</h1>
      <p>Status: {order.status}</p>
      <p>{order.buyer_name}<br />{order.address}</p>
      <ul>
        {(order.items || []).map((item) => (
          <li key={item.product_id}>
            {item.quantity} × {item.name} — {pounds(item.price_pence)}
          </li>
        ))}
      </ul>
      <p className="price">Total {pounds(order.total_pence)}</p>
      {order.status !== "paid" && order.status !== "cancelled" && (
        <p><button type="button" onClick={markPaid}>Mark as paid</button></p>
      )}
      <h2>Gift label</h2>
      <form onSubmit={printLabel}>
        <label>
          Message
          <input name="message" placeholder="Happy Tuesday" />
        </label>
        <button type="submit">Print label</button>
      </form>
      {message && <p>{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
