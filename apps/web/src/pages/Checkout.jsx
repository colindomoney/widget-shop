import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, pounds } from "../api.js";
import { useShop } from "../App.jsx";

export function CheckoutPage() {
  const { user, ready } = useShop();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [coupon, setCoupon] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    api("/api/basket").then((basket) => setItems(basket.items)).catch((err) => setError(err.message));
  }, [user]);

  const total = items.reduce((sum, item) => sum + item.price_pence * item.quantity, 0);

  async function place(event) {
    event.preventDefault();
    setError("");
    const coupons = coupon.trim() ? [coupon.trim()] : [];
    try {
      const order = await api("/api/checkout", {
        method: "POST",
        body: {
          items: items.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
            price_pence: item.price_pence,
          })),
          coupons,
        },
      });
      navigate(`/orders/${order.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  if (ready && !user) return <p><Link to="/login?next=/checkout">Sign in</Link> to check out.</p>;

  return (
    <div className="narrow">
      <h1>Checkout</h1>
      {items.length === 0 ? (
        <p className="muted">Your basket is empty.</p>
      ) : (
        <form onSubmit={place}>
          <ul>
            {items.map((item) => (
              <li key={item.product_id}>
                {item.quantity} × {item.name} — {pounds(item.price_pence * item.quantity)}
              </li>
            ))}
          </ul>
          <p className="price">Total {pounds(total)}</p>
          <label>
            Coupon
            <input value={coupon} onChange={(event) => setCoupon(event.target.value)} placeholder="WELCOME10" />
          </label>
          <p className="muted">One code per order.</p>
          {error && <p className="error">{error}</p>}
          <button type="submit">Place order</button>
        </form>
      )}
    </div>
  );
}
