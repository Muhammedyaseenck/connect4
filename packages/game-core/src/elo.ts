export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/** scoreA: 1 = A won, 0.5 = draw, 0 = A lost. Zero-sum: B loses what A gains. */
export function newRatings(ratingA: number, ratingB: number, scoreA: 0 | 0.5 | 1, k = 32) {
  const delta = Math.round(k * (scoreA - expectedScore(ratingA, ratingB)));
  return { a: ratingA + delta, b: ratingB - delta, deltaA: delta, deltaB: -delta };
}
