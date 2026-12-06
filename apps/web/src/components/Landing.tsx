import { useState, type FormEvent } from "react";
import HeroBoard from "./HeroBoard";

export default function Landing({ onJoin }: { onJoin: (name: string) => Promise<string | null> }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const err = await onJoin(name.trim());
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <section className="hero">
      <div>
        <h1>Drop four in a row.</h1>
        <p className="lede">
          Play Connect 4 live against other people, or practice against a bot that looks six moves
          ahead. No sign-up, just pick a name.
        </p>
        <form className="join" onSubmit={submit}>
          <label htmlFor="name">Your name</label>
          <input
            id="name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={16}
            autoComplete="off"
            autoFocus
          />
          <button className="btn primary" type="submit" disabled={busy || name.trim().length < 2}>
            {busy ? "Connecting..." : "Start playing"}
          </button>
          <p className="hint">2 to 16 letters or numbers. Your rating is saved under this name.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      </div>
      <HeroBoard />
    </section>
  );
}