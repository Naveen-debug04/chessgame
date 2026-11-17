import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateElo, calculateMatchRatings } from '../src/utils/elo.js';
import { signToken, verifyToken } from '../src/config/jwt.js';
import { memoryStore } from '../src/models/memoryStore.js';

test('Elo Calculation: Balanced Equal Ratings', () => {
  const whiteRating = 1500;
  const blackRating = 1500;

  // White wins
  const result = calculateMatchRatings(whiteRating, blackRating, 'white');
  assert.equal(result.white.change, 16, 'White gains 16 Elo points');
  assert.equal(result.white.newRating, 1516);
  assert.equal(result.black.change, -16, 'Black loses 16 Elo points');
  assert.equal(result.black.newRating, 1484);
});

test('Elo Calculation: Draw between Equal Ratings', () => {
  const result = calculateMatchRatings(1500, 1500, 'draw');
  assert.equal(result.white.change, 0, 'No change on equal draw');
  assert.equal(result.black.change, 0, 'No change on equal draw');
});

test('Elo Calculation: Underdog Victory', () => {
  // Lower rated player (1200) beats Grandmaster (2000)
  const result = calculateMatchRatings(1200, 2000, 'white');
  assert.ok(result.white.change > 25, 'Underdog should earn substantial rating gain');
  assert.ok(result.black.change < -25, 'Favorite loses substantial rating on defeat');
});

test('JWT Security: Token Signing and Verification', () => {
  const payload = { id: 'usr_test_123', username: 'TestKnight' };
  const token = signToken(payload);
  assert.ok(token, 'Token string must be generated');

  const verified = verifyToken(token);
  assert.equal(verified.id, 'usr_test_123');
  assert.equal(verified.username, 'TestKnight');

  const invalid = verifyToken('tampered_invalid_token');
  assert.equal(invalid, null, 'Invalid token must return null');
});

test('Memory Store: Seed Users and Leaderboard', async () => {
  const leaderboard = await memoryStore.getLeaderboard(5);
  assert.ok(leaderboard.length >= 4, 'Should contain at least 4 demo grandmasters');
  assert.equal(leaderboard[0].username, 'AetherKnight', 'AetherKnight should be rank 1');
  assert.equal(leaderboard[0].rating, 2340);
});
