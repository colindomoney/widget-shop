import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, pounds } from "../api.js";
import { useShop } from "../App.jsx";

export function ProductPage() {
  const { slug } = useParams();
  const { user } = useShop();
  const [product, setProduct] = useState(null);
  const [stock, setStock] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setMessage("");
    setError("");
    api(`/api/products/${slug}`)
      .then((item) => {
        if (cancelled) return;
        setProduct(item);
        api(`/api/products/${item.id}/stock`)
          .then((row) => { if (!cancelled) setStock(row.stock); })
          .catch(() => { if (!cancelled) setStock(item.stock); });
      })
      .catch((err) => { if (!cancelled) setError(err.message); });
    api(`/api/products/${slug}/reviews`)
      .then((rows) => { if (!cancelled) setReviews(rows); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slug]);

  async function addToBasket(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api("/api/basket", {
        method: "POST",
        body: { product_id: product.id, quantity: Number(quantity) },
      });
      setMessage("In the basket.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function sendReview(event) {
    event.preventDefault();
    setError("");
    try {
      await api(`/api/products/${slug}/reviews`, { method: "POST", body: { body } });
      setBody("");
      setReviews(await api(`/api/products/${slug}/reviews`));
    } catch (err) {
      setError(err.message);
    }
  }

  if (error && !product) return <p className="error">{error}</p>;
  if (!product) return <p className="muted">Fetching the {slug}…</p>;

  return (
    <div className="split">
      <article className="product">
        <div>
          <p className="muted"><Link to="/">Catalogue</Link></p>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          <p className="price">{pounds(product.price_pence)}</p>
          <p className="muted">{stock === null ? "Asking the stockroom…" : `${stock} in the stockroom`}</p>
        </div>
        {user ? (
          <form onSubmit={addToBasket} className="row">
            <label>
              Quantity
              <input
                type="number"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </label>
            <button type="submit">Add to basket</button>
          </form>
        ) : (
          <p><Link to={`/login?next=/product/${slug}`}>Sign in</Link> to put one in the basket.</p>
        )}
        {message && <p>{message}</p>}
        {error && <p className="error">{error}</p>}
      </article>
      <aside>
        <h2>Notes from the shop floor</h2>
        {reviews.length === 0 && <p className="muted">No notes yet.</p>}
        {reviews.map((review) => (
          <div className="review" key={review.id}>
            <strong>{review.name}</strong>
            <p dangerouslySetInnerHTML={{ __html: review.body }} />
          </div>
        ))}
        {user && (
          <form onSubmit={sendReview}>
            <label>
              Add a note
              <textarea rows="4" value={body} onChange={(event) => setBody(event.target.value)} />
            </label>
            <button type="submit">Post</button>
          </form>
        )}
      </aside>
    </div>
  );
}
