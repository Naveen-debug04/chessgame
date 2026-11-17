import React from 'react';

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const PIECE_SYMBOLS = {
  w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕' },
  b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' }
};

export default function CapturedPieces({ currentFen }) {
  if (!currentFen) return null;

  const fenBoard = currentFen.split(' ')[0];

  const currentPieces = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 }
  };

  for (const char of fenBoard) {
    if ('pnbrq'.includes(char)) {
      currentPieces.b[char] += 1;
    } else if ('PNBRQ'.includes(char)) {
      currentPieces.w[char.toLowerCase()] += 1;
    }
  }

  const initialPieces = { p: 8, n: 2, b: 2, r: 2, q: 1 };

  const whiteCaptured = []; // Black pieces captured by White
  const blackCaptured = []; // White pieces captured by Black

  let whiteAdvantage = 0;
  let blackAdvantage = 0;

  let whiteScore = 0;
  let blackScore = 0;

  for (const [type, count] of Object.entries(initialPieces)) {
    // Missing black pieces (captured by White)
    const missingBlack = count - currentPieces.b[type];
    for (let i = 0; i < missingBlack; i++) {
      whiteCaptured.push(type);
      whiteScore += PIECE_VALUES[type];
    }

    // Missing white pieces (captured by Black)
    const missingWhite = count - currentPieces.w[type];
    for (let i = 0; i < missingWhite; i++) {
      blackCaptured.push(type);
      blackScore += PIECE_VALUES[type];
    }
  }

  if (whiteScore > blackScore) whiteAdvantage = whiteScore - blackScore;
  else if (blackScore > whiteScore) blackAdvantage = blackScore - whiteScore;

  return {
    whiteCapturedList: whiteCaptured,
    blackCapturedList: blackCaptured,
    whiteAdvantage,
    blackAdvantage,
    renderWhiteCaptured: (
      <div className="flex items-center gap-1 text-sm font-serif select-none">
        {whiteCaptured.map((p, idx) => (
          <span key={idx} className="text-verse-ivory/80 opacity-90">{PIECE_SYMBOLS.b[p]}</span>
        ))}
        {whiteAdvantage > 0 && (
          <span className="text-[11px] font-mono font-bold text-verse-emerald ml-1">+{whiteAdvantage}</span>
        )}
      </div>
    ),
    renderBlackCaptured: (
      <div className="flex items-center gap-1 text-sm font-serif select-none">
        {blackCaptured.map((p, idx) => (
          <span key={idx} className="text-verse-slate">{PIECE_SYMBOLS.w[p]}</span>
        ))}
        {blackAdvantage > 0 && (
          <span className="text-[11px] font-mono font-bold text-verse-emerald ml-1">+{blackAdvantage}</span>
        )}
      </div>
    )
  };
}
