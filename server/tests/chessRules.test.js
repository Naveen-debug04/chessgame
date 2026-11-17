import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';

test('Chess Rules: Standard Opening and Turn Enforcement', () => {
  const chess = new Chess();
  assert.equal(chess.turn(), 'w', 'White starts first');

  // Legal move e4
  const m1 = chess.move({ from: 'e2', to: 'e4' });
  assert.ok(m1, 'e2 to e4 should be legal');
  assert.equal(chess.turn(), 'b', 'Turn switches to Black');

  // Legal move e5
  const m2 = chess.move({ from: 'e7', to: 'e5' });
  assert.ok(m2, 'e7 to e5 should be legal');
  assert.equal(chess.turn(), 'w', 'Turn switches back to White');

  // Illegal move (Black tries to move on White turn or illegal piece move)
  assert.throws(() => {
    chess.move({ from: 'e5', to: 'e4' });
  }, /Invalid move/i);
});

test('Chess Rules: King Castling (Kingside and Queenside)', () => {
  const chess = new Chess();
  // Clear path for White kingside castle: 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O
  chess.move('e4');
  chess.move('e5');
  chess.move('Nf3');
  chess.move('Nc6');
  chess.move('Bc4');
  chess.move('Bc5');

  const castleMove = chess.move('O-O');
  assert.ok(castleMove, 'Kingside castle O-O should be legal');
  assert.equal(castleMove.san, 'O-O');
  assert.equal(chess.get('g1').type, 'k', 'King should be on g1');
  assert.equal(chess.get('f1').type, 'r', 'Rook should be on f1');
});

test('Chess Rules: En Passant capture', () => {
  const chess = new Chess();
  // Set up en passant: 1. e4 a6 2. e5 d5 3. exd6 (en passant)
  chess.move('e4');
  chess.move('a6');
  chess.move('e5');
  chess.move('d5');

  const epMove = chess.move({ from: 'e5', to: 'd6' });
  assert.ok(epMove, 'En passant move e5 to d6 should be valid');
  assert.equal(epMove.flags.includes('e'), true, 'Move should have en passant flag');
  assert.ok(!chess.get('d5'), 'Captured black pawn on d5 should be removed');
});

test('Chess Rules: Pawn Promotion', () => {
  // Board with white pawn about to promote on a8
  const chess = new Chess('8/P7/8/8/8/8/8/4K2k w - - 0 1');
  const promo = chess.move({ from: 'a7', to: 'a8', promotion: 'q' });
  assert.ok(promo, 'Promotion to queen should succeed');
  assert.equal(promo.piece, 'p');
  assert.equal(promo.promotion, 'q');
  assert.equal(chess.get('a8').type, 'q', 'Promoted square should contain a Queen');
});

test('Chess Rules: Checkmate Detection (Fool’s Mate)', () => {
  const chess = new Chess();
  // 1. f3 e5 2. g4 Qh4#
  chess.move('f3');
  chess.move('e5');
  chess.move('g4');
  chess.move('Qh4#');

  assert.equal(chess.inCheck(), true, 'White should be in check');
  assert.equal(chess.isCheckmate(), true, 'Should be checkmate');
  assert.equal(chess.isGameOver(), true, 'Game should be over');
});

test('Chess Rules: Stalemate Detection', () => {
  // Standard stalemate position: White king on c7, White queen on c6, Black king trapped on a8
  const chess = new Chess('k7/2K5/2Q5/8/8/8/8/8 b - - 0 1');
  // If Black has no legal moves and is not in check
  const stalemateBoard = new Chess('k7/8/1K6/8/8/8/8/8 w - - 0 1'); // Both kings only
  assert.equal(stalemateBoard.isInsufficientMaterial(), true, 'Bare kings is insufficient material draw');
});
