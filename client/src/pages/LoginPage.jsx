import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function LoginPage() {
  const {
    user,
    token,
    checking,
    login,
    register,
    sessionMessage,
    clearSessionMessage,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const from = location.state?.from;
  const destination = from
    ? `${from.pathname}${from.search || ""}${from.hash || ""}`
    : "/books";

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
    setPassword("");
    clearSessionMessage();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setError("");
    clearSessionMessage();

    try {
      const credentials = {
        email: email.trim(),
        password,
      };

      if (mode === "login") {
        await login(credentials);
      } else {
        await register(credentials);
      }

      setPassword("");
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <main>
        <h1>Reading List</h1>
        <p>Checking session...</p>
      </main>
    );
  }

  if (user && token) {
    return <Navigate to={destination} replace />;
  }

  return (
    <main>
      <h1>Reading List</h1>

      <h2>{mode === "login" ? "Login" : "Register"}</h2>

      <p>
        {mode === "login"
          ? "Sign in to manage your reading list."
          : "Create an account to start your reading list."}
      </p>

      <div>
        <button
          type="button"
          onClick={() => changeMode("login")}
          disabled={mode === "login" || submitting}
        >
          Login
        </button>

        <button
          type="button"
          onClick={() => changeMode("register")}
          disabled={mode === "register" || submitting}
        >
          Register
        </button>
      </div>

      {sessionMessage && (
        <p role="alert" style={{ color: "crimson" }}>
          {sessionMessage}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="auth-email">Email</label>

          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            disabled={submitting}
          />
        </div>

        <div>
          <label htmlFor="auth-password">Password</label>

          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={
              mode === "login"
                ? "current-password"
                : "new-password"
            }
            required
            disabled={submitting}
          />
        </div>

        {mode === "register" && (
          <p>Password must be at least 8 characters.</p>
        )}

        {error && (
          <p role="alert" style={{ color: "crimson" }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting
            ? "Please wait..."
            : mode === "login"
              ? "Sign In"
              : "Create Account"}
        </button>
      </form>
    </main>
  );
}