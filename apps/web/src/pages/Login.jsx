import { Link, useSearchParams } from "react-router-dom";

export function LoginPage() {
  const [params] = useSearchParams();
  const next = params.get("next") || "/";

  return (
    <div className="narrow">
      <h1>Sign in</h1>
      <form method="post" action="/api/login">
        <input type="hidden" name="next" value={next} />
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button type="submit">Sign in</button>
      </form>
      <p><Link to="/reset">Forgotten your password?</Link></p>
      <p>New here? <Link to="/register">Register an account</Link>.</p>
    </div>
  );
}
