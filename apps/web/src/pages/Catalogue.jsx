import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, pounds } from "../api.js";

export function CataloguePage() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/products").then(setProducts).catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <h1>Things with no settled name</h1>
      <p className="lede">
        Widgets, gizmos, and the odd bobbin. If you know what you came in for, the search box is up top.
        If you do not, start anywhere.
      </p>
      {error && <p className="error">{error}</p>}
      <div className="grid">
        {products.map((product) => (
          <article className="card" key={product.id}>
            <h2><Link to={`/product/${product.slug}`}>{product.name}</Link></h2>
            <p>{product.description}</p>
            <div className="price">{pounds(product.price_pence)}</div>
          </article>
        ))}
      </div>
    </>
  );
}
