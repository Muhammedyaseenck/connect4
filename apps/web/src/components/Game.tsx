import type { Player, RoomView } from "@connect4/game-core";
import { socket } from "../socket";
import Board from "./Board";

export default function Game({ view, onLeave }: { view: RoomView; onLeave: () => void }) {
  const { state, you, names, vsAI, ratingDelta } = view;
  const over = state.status !== "playing";
  const myTurn = !over && state.turn === you;

  let headline = myTurn ? "Your move" : `${names[state.turn]}'s move`;
  if (state.status === "won") headline = state.winner === you ? "You won!" : `${names[state.winner!]} won`;
  if (state.status === "draw") headline = "It's a draw";

  let sub = "";
  if (over) {
    if (vsAI) sub = "Practice game, no rating change.";
    else if (ratingDelta !== undefined) sub = `Rating ${ratingDelta >= 0 ? "+" : ""}${ratingDelta}`;
  }

  const panel = (seat: Player) => (
    <div
      className={`player p${seat}${!over && state.turn === seat ? " active" : ""}${
        state.winner === seat ? " winner" : ""
      }`}
    >
      <i className={`disc p${seat}`} />
      <b>{names[seat]}</b>
      {you === seat && <span className="you">you</span>}
    </div>
  );

  return (
    <section className="game">
      <div className="players">
        {panel(1)}
        {panel(2)}
      </div>
      <div className="status">
        <h2 aria-live="polite">{headline}</h2>
        {sub && <p className="hint">{sub}</p>}
      </div>
      <Board
        board={state.board}
        winningCells={state.winningCells}
        disabled={!myTurn}
        myColor={you}
        onColumn={(c) => socket.emit("move", c)}
      />
      <button className={over ? "btn primary" : "btn"} onClick={onLeave}>
        {over ? "Back to lobby" : "Forfeit game"}
      </button>
    </section>
  );
}