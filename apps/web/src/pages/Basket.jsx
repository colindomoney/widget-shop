import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, pounds } from "../api.js";
import { useShop } from "../App.jsx";

export function BasketPage() {
  const { user, ready } = useShop();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    const basket = await api("/api/basket");
    setItems(basket.items);
  }

  useEffect(() => {
    if (!user) return;
    load().catch((err) => setError(err.message));
  }, [user]);

  async function update(productId, quantity) {
    setError("");
    try {
      const basket = await api("/api/basket", {
        method: "POST",
        body: { product_id: productId, quantity: Number(quantity) },
      });
      setItems(basket.items);
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(productId) {
    const basket = await api(`/api/basket/${productId}`, { method: "DELETE" });
    setItems(basket.items);
  }

  if (ready && !user) return <p><Link to="/login?next=/basket">Sign in</Link> to see your basket.</p>;

  const total = items.reduce((sum, item) => sum + item.price_pence * item.quantity, 0);

  return (
    <>
      <h1>Basket</h1>
      {error && <p className="error">{error}</p>}
      {items.length === 0 ? (
        <p className="muted">Nothing in here yet. The <Link to="/">catalogue</Link> is patient.</p>
      ) : (
        <>
          <table>
            <thead>
              <tr><th>Item</th><th>Quantity</th><th>Price</th><th></th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.product_id}>
                  <td><Link to={`/product/${item.slug}`}>{item.name}</Link></td>
                  <td>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(event) => update(item.product_id, event.target.value)}
                    />
                  </td>
                  <td>{pounds(item.price_pence * item.quantity)}</td>
                  <td><button className="quiet" type="button" onClick={() => remove(item.product_id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="price">Total {pounds(total)}</p>
          <Link to="/checkout">Checkout</Link>
        </>
      )}
    </>
  );
}
