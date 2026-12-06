import { describe, it, expect } from "vitest";
import { newRatings } from "./index";

describe("elo", () => {
  it("equal ratings: winner gains 16, loser loses 16", () => {
    const r = newRatings(1200, 1200, 1);
    expect(r.deltaA).toBe(16);
    expect(r.deltaB).toBe(-16);
  });
  it("draw between equals changes nothing", () => {
    expect(newRatings(1200, 1200, 0.5).deltaA).toBe(0);
  });
  it("upset win gives more points", () => {
    expect(newRatings(1000, 1400, 1).deltaA).toBeGreaterThan(16);
  });
});
