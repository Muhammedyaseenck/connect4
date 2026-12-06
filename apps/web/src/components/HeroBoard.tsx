import type { CSSProperties } from "react";

// Top row first. R = red, Y = yellow.
const PATTERN = [
  ".......",
  ".......",
  "...R...",
  "..YR...",
  ".YRYR..",
  "RYYRRY.",
];

export default function HeroBoard() {
  return (
    <div className="board-wrap hero-board" aria-hidden="true">
      <div className="board">
        {Array.from({ length: 7 }, (_, c) => (
          <div className="column" key={c}>
            <div className="col-cells">
              {PATTERN.map((row, r) => {
                const ch = row[c];
                const cls = ch === "R" ? "p1" : ch === "Y" ? "p2" : "p0";
                const delay = 0.3 + (5 - r) * 0.12 + c * 0.05;
                return (
                  <span
                    key={r}
                    className={`cell ${cls}`}
                    style={{ "--row": r, "--d": `${delay}s` } as CSSProperties}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}