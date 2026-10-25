import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useShop } from "../App.jsx";

export function AccountPage() {
  const { user, ready, refresh } = useShop();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setAddress(user.address || "");
    setNote(user.preferences?.note || "");
  }, [user]);

  async function save(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api("/api/account", {
        method: "PATCH",
        body: { name, address, preferences: { note } },
      });
      await refresh();
      setMessage("Saved.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.target);
    try {
      await api("/api/account/password", {
        method: "POST",
        body: {
          current_password: form.get("current_password"),
          new_password: form.get("new_password"),
        },
      });
      event.target.reset();
      setMessage("Password changed.");
    } catch (err) {
      setError(err.message);
    }
  }

  if (ready && !user) return <p><Link to="/login?next=/account">Sign in</Link> to see your account.</p>;
  if (!user) return null;

  return (
    <div className="narrow">
      <h1>Account</h1>
      <p className="muted">{user.email}</p>
      <form onSubmit={save}>
        <label>Name <input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Address <textarea rows="3" value={address} onChange={(event) => setAddress(event.target.value)} /></label>
        <label>
          Delivery note
          <input value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        <button type="submit">Save</button>
      </form>
      <h2>Password</h2>
      <form onSubmit={changePassword}>
        <label>Current password <input name="current_password" type="password" required /></label>
        <label>New password <input name="new_password" type="password" required /></label>
        <button type="submit">Change password</button>
      </form>
      {message && <p>{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
