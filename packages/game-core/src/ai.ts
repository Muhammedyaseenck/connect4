import { COLS, ROWS, applyMove, type Board, type GameState, type Player } from "./game";

export type Difficulty = "easy" | "medium" | "hard";

const DEPTH: Record<Difficulty, number> = { easy: 2, medium: 4, hard: 6 };
// Search the centre first: better alpha-beta pruning.
const ORDER = [3, 2, 4, 1, 5, 0, 6];

function scoreWindow(cells: number[], me: Player): number {
  const opp = me === 1 ? 2 : 1;
  const mine = cells.filter((x) => x === me).length;
  const theirs = cells.filter((x) => x === opp).length;
  const empty = cells.filter((x) => x === 0).length;
  if (mine === 3 && empty === 1) return 5;
  if (mine === 2 && empty === 2) return 2;
  if (theirs === 3 && empty === 1) return -4;
  return 0;
}

function evaluate(board: Board, me: Player): number {
  let score = 0;
  for (let r = 0; r < ROWS; r++) if (board[r][3] === me) score += 3;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      for (const [dr, dc] of dirs) {
        const er = r + 3 * dr;
        const ec = c + 3 * dc;
        if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
        const window = [0, 1, 2, 3].map((i) => board[r + dr * i][c + dc * i]);
        score += scoreWindow(window, me);
      }
    }
  }
  return score;
}

function minimax(state: GameState, depth: number, alpha: number, beta: number, me: Player): number {
  if (state.status === "won") return state.winner === me ? 1_000_000 + depth : -1_000_000 - depth;
  if (state.status === "draw") return 0;
  if (depth === 0) return evaluate(state.board, me);

  const maximizing = state.turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const col of ORDER) {
    if (state.board[0][col] !== 0) continue;
    const score = minimax(applyMove(state, col), depth - 1, alpha, beta, me);
    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }
    if (alpha >= beta) break;
  }
  return best;
}

/** Minimax with alpha-beta pruning. Plays for whoever's turn it is. */
export function bestMove(
  state: GameState,
  difficulty: Difficulty = "medium",
  rng: () => number = Math.random
): number {
  const moves = ORDER.filter((c) => state.board[0][c] === 0);
  if (moves.length === 0) throw new Error("No legal moves");
  if (difficulty === "easy" && rng() < 0.3) return moves[Math.floor(rng() * moves.length)];

  const me = state.turn;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const col of moves) {
    const s = minimax(applyMove(state, col), DEPTH[difficulty] - 1, -Infinity, Infinity, me);
    if (s > bestScore) {
      bestScore = s;
      best = col;
    }
  }
  return best;
}
