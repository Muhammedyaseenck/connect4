import { useState, type FormEvent } from "react";
import HeroBoard from "./HeroBoard";

interface Props {
  onLogin: (email: string, password: string) => Promise<string | null>;
  onRegister: (email: string, username: string, password: string) => Promise<string | null>;
}

export default function Landing({ onLogin, onRegister }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";
  const ready =
    email.trim() !== "" &&
    password.length >= (isRegister ? 8 : 1) &&
    (!isRegister || username.trim().length >= 2);

  function switchMode(m: "login" | "register") {
    setMode(m);
    setError("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const err = isRegister
      ? await onRegister(email.trim(), username.trim(), password)
      : await onLogin(email.trim(), password);
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <section className="hero">
      <div>
        <h1>Drop four in a row.</h1>
        <p className="lede">
          Play Connect 4 live against other people, or practice against a bot that looks six moves
          ahead. Make an account to keep your rating.
        </p>

        <form className="auth" onSubmit={submit}>
          <div className="auth-discs" aria-hidden="true"><i className="red" /><i className="yellow" /></div>

          <div className="auth-tabs" role="group" aria-label="Login or register">
            <button type="button" aria-pressed={!isRegister} onClick={() => switchMode("login")}>Log in</button>
            <button type="button" aria-pressed={isRegister} onClick={() => switchMode("register")}>Register</button>
          </div>

          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="field"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoFocus
          />

          {isRegister && (
            <>
              <label htmlFor="username">Player name</label>
              <input
                id="username"
                className="field"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={16}
                autoComplete="nickname"
              />
              <p className="hint">Shown on the leaderboard. 2 to 16 letters or numbers.</p>
            </>
          )}

          <label htmlFor="password">Password</label>
          <input
            id="password"
            className="field"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isRegister ? "new-password" : "current-password"}
          />
          {isRegister && <p className="hint">At least 8 characters.</p>}

          <button className="btn primary" type="submit" disabled={busy || !ready}>
            {busy ? "One moment..." : isRegister ? "Create account" : "Log in"}
          </button>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      </div>
      <HeroBoard />
    </section>
  );
}