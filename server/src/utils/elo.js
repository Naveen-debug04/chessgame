/**
 * Elo Rating Calculation Utility
 * Standard FIDE-aligned formula for rating adjustments
 */

export function calculateElo(playerRating, opponentRating, score, kFactor = 32) {
  // Expected probability of winning
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  // Rating change
  const change = Math.round(kFactor * (score - expected));
  const newRating = Math.max(100, playerRating + change); // Minimum floor 100
  return {
    change,
    newRating,
    expected: Number(expected.toFixed(3))
  };
}

export function calculateMatchRatings(whiteRating, blackRating, result) {
  // result: 'white', 'black', or 'draw'
  let whiteScore = 0.5;
  let blackScore = 0.5;

  if (result === 'white') {
    whiteScore = 1;
    blackScore = 0;
  } else if (result === 'black') {
    whiteScore = 0;
    blackScore = 1;
  }

  const white = calculateElo(whiteRating, blackRating, whiteScore);
  const black = calculateElo(blackRating, whiteRating, blackScore);

  return {
    white: {
      oldRating: whiteRating,
      newRating: white.newRating,
      change: white.change
    },
    black: {
      oldRating: blackRating,
      newRating: black.newRating,
      change: black.change
    }
  };
}
