import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Game } from '../models/Game.js';
import { isDbConnected } from './db.js';

export async function seedMongoDatabase() {
  if (!isDbConnected()) return;

  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log(`[CHESSVERSE DB] MongoDB already initialized (${userCount} users present).`);
      return;
    }

    console.log('[CHESSVERSE DB] Seeding initial Grandmasters and sample game into MongoDB Atlas...');
    const passwordHash = await bcrypt.hash('password123', 10);

    const demoUsers = [
      {
        username: 'AetherKnight',
        email: 'aether@chessverse.io',
        passwordHash,
        avatar: 'avatar-1',
        title: 'International Master',
        bio: 'Tactical aggression and sharp dynamic positions.',
        rating: 2340,
        bulletRating: 2280,
        blitzRating: 2340,
        rapidRating: 2390,
        gamesPlayed: 142,
        wins: 98,
        losses: 31,
        draws: 13,
        status: 'online',
        preferences: { boardTheme: 'emerald', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' }
      },
      {
        username: 'ValkyrieGambit',
        email: 'valkyrie@chessverse.io',
        passwordHash,
        avatar: 'avatar-2',
        title: 'FIDE Master',
        bio: 'Specializing in hypermodern openings and king attacks.',
        rating: 2185,
        bulletRating: 2210,
        blitzRating: 2185,
        rapidRating: 2150,
        gamesPlayed: 110,
        wins: 72,
        losses: 26,
        draws: 12,
        status: 'online',
        preferences: { boardTheme: 'midnight', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' }
      },
      {
        username: 'ShadowBishop',
        email: 'shadow@chessverse.io',
        passwordHash,
        avatar: 'avatar-3',
        title: 'Candidate Master',
        bio: 'Positional maneuvering in the Queen’s Indian.',
        rating: 1940,
        bulletRating: 1890,
        blitzRating: 1940,
        rapidRating: 1960,
        gamesPlayed: 85,
        wins: 51,
        losses: 25,
        draws: 9,
        status: 'offline',
        preferences: { boardTheme: 'emerald', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' }
      },
      {
        username: 'ZenithRook',
        email: 'zenith@chessverse.io',
        passwordHash,
        avatar: 'avatar-4',
        title: 'Master',
        bio: 'Calculated sacrifices. Every pawn has a destiny.',
        rating: 1820,
        bulletRating: 1850,
        blitzRating: 1820,
        rapidRating: 1790,
        gamesPlayed: 64,
        wins: 38,
        losses: 20,
        draws: 6,
        status: 'online',
        preferences: { boardTheme: 'emerald', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' }
      }
    ];

    const createdUsers = await User.insertMany(demoUsers);
    console.log(`[CHESSVERSE DB] Successfully seeded ${createdUsers.length} grandmaster accounts!`);

    // Seed sample match
    const sampleGame = {
      whitePlayer: { id: createdUsers[0]._id.toString(), username: createdUsers[0].username, rating: createdUsers[0].rating, avatar: createdUsers[0].avatar },
      blackPlayer: { id: createdUsers[1]._id.toString(), username: createdUsers[1].username, rating: createdUsers[1].rating, avatar: createdUsers[1].avatar },
      status: 'completed',
      result: 'white',
      terminationReason: 'checkmate',
      timeControl: { name: 'Blitz 3+2', type: 'blitz', initialSeconds: 180, incrementSeconds: 2 },
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      currentFen: 'r1bqk2r/pppp1ppp/2n5/4p3/1bB1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 5',
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bb4 4. Nc3 Nf6',
      moves: [
        { from: 'e2', to: 'e4', san: 'e4', piece: 'p', color: 'w' },
        { from: 'e7', to: 'e5', san: 'e5', piece: 'p', color: 'b' },
        { from: 'g1', to: 'f3', san: 'Nf3', piece: 'n', color: 'w' },
        { from: 'b8', to: 'c6', san: 'Nc6', piece: 'n', color: 'b' }
      ],
      completedAt: new Date()
    };

    await Game.create(sampleGame);
    console.log('[CHESSVERSE DB] Successfully seeded sample game history into MongoDB Atlas!');
  } catch (err) {
    console.warn('[CHESSVERSE DB] Seeding warning:', err.message);
  }
}
