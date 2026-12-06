import { useEffect, useState } from "react";
import type { Difficulty, PlayerRecord } from "@connect4/game-core";
import { socket } from "../socket";
import Leaderboard from "./Leaderboard";

const LEVELS: { id: Difficulty; label: string }[] = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
];

export default function Lobby({ name, queued }: { name: string; queued: boolean }) {
  const [profile, setProfile] = useState<PlayerRecord | null>(null);
  const [level, setLevel] = useState<Difficulty>("medium");

  useEffect(() => {
    socket.emit("get_profile", (p) => setProfile(p));
  }, []);

  const games = profile ? profile.wins + profile.losses + profile.draws : 0;
  const winRate = profile && games ? Math.round((profile.wins / games) * 100) : 0;

  return (
    <div className="lobby">
      <section className="card">
        <h2>Play</h2>
        {queued ? (
          <div className="searching">
            <div className="pulse-discs"><i className="red" /><i className="yellow" /></div>
            <p>Looking for an opponent...</p>
            <button className="btn" onClick={() => socket.emit("cancel_match")}>Cancel search</button>
          </div>
        ) : (
          <>
            <button className="btn primary big" onClick={() => socket.emit("quick_match")}>
              Quick match
              <small>Ranked. Pairs you with the next player who joins.</small>
            </button>
            <div className="bot">
              <h3>Practice against the bot</h3>
              <div className="seg" role="group" aria-label="Bot difficulty">
                {LEVELS.map((l) => (
                  <button key={l.id} aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>
                    {l.label}
                  </button>
                ))}
              </div>
              <button className="btn" onClick={() => socket.emit("play_ai", level)}>
                Start practice game
              </button>
              <p className="hint">Practice games don't change your rating.</p>
            </div>
          </>
        )}
      </section>

      <aside className="side">
        <section className="card profile">
          <h2>{name}</h2>
          <div className="rating">{profile ? profile.rating : "..."}</div>
          <p className="hint">ELO rating. Everyone starts at 1200.</p>
          <dl className="stats">
            <div><dt>Wins</dt><dd>{profile?.wins ?? 0}</dd></div>
            <div><dt>Losses</dt><dd>{profile?.losses ?? 0}</dd></div>
            <div><dt>Draws</dt><dd>{profile?.draws ?? 0}</dd></div>
            <div><dt>Win rate</dt><dd>{winRate}%</dd></div>
          </dl>
        </section>
        <Leaderboard me={name} />
      </aside>
    </div>
  );
}