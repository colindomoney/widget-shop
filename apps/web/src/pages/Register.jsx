import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useShop } from "../App.jsx";

export function RegisterPage() {
  const navigate = useNavigate();
  const { refresh } = useShop();
  const [error, setError] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    setError("");
    try {
      await api("/api/register", {
        method: "POST",
        body: {
          name: form.get("name"),
          email: form.get("email"),
          address: form.get("address"),
          password: form.get("password"),
        },
      });
      await refresh();
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="narrow">
      <h1>Register</h1>
      <form onSubmit={onSubmit}>
        <label>Name <input name="name" required /></label>
        <label>Email <input name="email" type="email" autoComplete="username" required /></label>
        <label>Address <textarea name="address" rows="3" /></label>
        <label>Password <input name="password" type="password" autoComplete="new-password" required /></label>
        {error && <p className="error">{error}</p>}
        <button type="submit">Create account</button>
      </form>
      <p>Already registered? <Link to="/login">Sign in</Link>.</p>
    </div>
  );
}
