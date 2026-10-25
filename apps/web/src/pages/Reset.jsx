import { useState } from "react";
import { api } from "../api.js";

export function ResetPage() {
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function ask(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.target);
    try {
      const result = await api("/api/account/forgot", {
        method: "POST",
        body: { email: form.get("email") },
      });
      setNotice(result.message);
    } catch (err) {
      setError(err.message);
    }
  }

  async function reset(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.target);
    try {
      await api("/api/account/reset", {
        method: "POST",
        body: {
          email: form.get("email"),
          token: form.get("token"),
          password: form.get("password"),
        },
      });
      setNotice("Password updated. You can sign in.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="narrow">
      <h1>Reset a password</h1>
      <form onSubmit={ask}>
        <label>Email <input name="email" type="email" required /></label>
        <button type="submit">Request a reset</button>
      </form>
      <h2>Already have a reset token?</h2>
      <form onSubmit={reset}>
        <label>Email <input name="email" type="email" required /></label>
        <label>Token <input name="token" required /></label>
        <label>New password <input name="password" type="password" required /></label>
        <button type="submit">Set password</button>
      </form>
      {notice && <p>{notice}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
