import { useEffect, useState } from "react";
import type { LeaderboardEntry } from "@connect4/game-core";
import { socket } from "../socket";

export default function Leaderboard({ me }: { me: string }) {
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);

  const load = () => {
    socket.emit("get_leaderboard", (r) => setRows(r));
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <section className="card">
      <div className="card-head">
        <h2>Top players</h2>
        <button className="linkbtn" onClick={load}>Refresh</button>
      </div>
      {rows.length === 0 ? (
        <p className="hint">No ranked games yet. Finish one to get on the board.</p>
      ) : (
        <table className="board-table">
          <thead>
            <tr><th>#</th><th>Player</th><th>Rating</th><th>W-L-D</th></tr>
          </thead>
          <tbody>
            {rows.map((p, i) => (
              <tr key={p.name} className={p.name === me ? "me" : ""}>
                <td>{i + 1}</td>
                <td>{p.name}</td>
                <td>{p.rating}</td>
                <td>{p.wins}-{p.losses}-{p.draws}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}