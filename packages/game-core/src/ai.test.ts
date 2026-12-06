import { describe, it, expect } from "vitest";
import { createGame, applyMove, bestMove } from "./index";

const play = (moves: number[]) => moves.reduce((s, c) => applyMove(s, c), createGame());

describe("minimax AI", () => {
  it("takes an immediate win", () => {
    const s = play([0, 0, 1, 1, 2, 2]); // player 1 can win at column 3
    expect(bestMove(s, "medium")).toBe(3);
  });

  it("blocks an immediate loss", () => {
    const s = play([0, 6, 1, 6, 2]); // player 2 must block column 3
    expect(bestMove(s, "medium")).toBe(3);
  });

  it("always returns a legal column", () => {
    const col = bestMove(createGame(), "hard");
    expect(col).toBeGreaterThanOrEqual(0);
    expect(col).toBeLessThan(7);
  });
});
