import { describe, it, expect } from "vitest";
import { createGame, applyMove, legalMoves, GameState } from "./index";

const play = (moves: number[]): GameState =>
  moves.reduce((s, c) => applyMove(s, c), createGame());

describe("connect4 core", () => {
  it("starts empty with player 1 to move", () => {
    const g = createGame();
    expect(g.turn).toBe(1);
    expect(legalMoves(g)).toHaveLength(7);
  });

  it("drops pieces to the bottom and alternates turns", () => {
    const g = play([3, 3]);
    expect(g.board[5][3]).toBe(1);
    expect(g.board[4][3]).toBe(2);
    expect(g.turn).toBe(1);
  });

  it("does not mutate previous state", () => {
    const g = createGame();
    applyMove(g, 0);
    expect(g.board[5][0]).toBe(0);
  });

  it("detects a horizontal win", () => {
    const g = play([0, 0, 1, 1, 2, 2, 3]);
    expect(g.status).toBe("won");
    expect(g.winner).toBe(1);
  });

  it("detects a vertical win", () => {
    const g = play([0, 1, 0, 1, 0, 1, 0]);
    expect(g.winner).toBe(1);
  });

  it("detects a diagonal win", () => {
    const g = play([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]);
    expect(g.winner).toBe(1);
  });

  it("rejects moves in a full column and after game over", () => {
    const full = play([0, 0, 0, 0, 0, 0]);
    expect(() => applyMove(full, 0)).toThrow();
    const won = play([0, 0, 1, 1, 2, 2, 3]);
    expect(() => applyMove(won, 4)).toThrow();
  });

  it("rejects invalid columns", () => {
    expect(() => applyMove(createGame(), 7)).toThrow();
    expect(() => applyMove(createGame(), -1)).toThrow();
  });
});
