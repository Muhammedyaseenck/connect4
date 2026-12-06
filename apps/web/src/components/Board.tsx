import type { CSSProperties } from "react";
import { COLS, ROWS, type Board as BoardData, type Player } from "@connect4/game-core";

interface Props {
  board: BoardData;
  winningCells: [number, number][];
  disabled: boolean;
  myColor: Player;
  onColumn: (col: number) => void;
}

export default function Board({ board, winningCells, disabled, myColor, onColumn }: Props) {
  const win = new Set(winningCells.map(([r, c]) => `${r}-${c}`));
  return (
    <div className="board-wrap">
      <div className="board">
        {Array.from({ length: COLS }, (_, c) => (
          <button
            key={c}
            className="column"
            disabled={disabled || board[0][c] !== 0}
            onClick={() => onColumn(c)}
            aria-label={`Drop a piece in column ${c + 1}`}
          >
            <span className={`ghost p${myColor}`} />
            <span className="col-cells">
              {Array.from({ length: ROWS }, (_, r) => (
                <span
                  key={r}
                  className={`cell p${board[r][c]}${win.has(`${r}-${c}`) ? " win" : ""}`}
                  style={{ "--row": r } as CSSProperties}
                />
              ))}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}