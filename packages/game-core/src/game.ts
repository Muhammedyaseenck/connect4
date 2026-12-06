export const ROWS = 6;
export const COLS = 7;

export type Player = 1 | 2;
export type Cell = 0 | Player;
export type Board = Cell[][]; // board[row][col], row 0 = top
export type Status = "playing" | "won" | "draw";

export interface GameState {
  board: Board;
  turn: Player;
  status: Status;
  winner: Player | null;
  winningCells: [number, number][];
}

export function createGame(): GameState {
  return {
    board: Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0)),
    turn: 1,
    status: "playing",
    winner: null,
    winningCells: [],
  };
}

export function legalMoves(state: GameState): number[] {
  if (state.status !== "playing") return [];
  const moves: number[] = [];
  for (let c = 0; c < COLS; c++) if (state.board[0][c] === 0) moves.push(c);
  return moves;
}

/** Pure function: returns a NEW state, or throws on an illegal move. */
export function applyMove(state: GameState, col: number): GameState {
  if (state.status !== "playing") throw new Error("Game is over");
  if (!Number.isInteger(col) || col < 0 || col >= COLS) throw new Error("Invalid column");
  if (state.board[0][col] !== 0) throw new Error("Column is full");

  const board = state.board.map((r) => [...r]) as Board;
  let row = ROWS - 1;
  while (board[row][col] !== 0) row--;
  board[row][col] = state.turn;

  const winningCells = findWin(board, row, col, state.turn);
  if (winningCells.length) {
    return { board, turn: state.turn, status: "won", winner: state.turn, winningCells };
  }
  if (board[0].every((c) => c !== 0)) {
    return { board, turn: state.turn, status: "draw", winner: null, winningCells: [] };
  }
  return {
    board,
    turn: state.turn === 1 ? 2 : 1,
    status: "playing",
    winner: null,
    winningCells: [],
  };
}

const DIRECTIONS: [number, number][] = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal down-right
  [1, -1], // diagonal down-left
];

function findWin(board: Board, row: number, col: number, p: Player): [number, number][] {
  for (const [dr, dc] of DIRECTIONS) {
    const cells: [number, number][] = [[row, col]];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === p) {
        cells.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return [];
}
