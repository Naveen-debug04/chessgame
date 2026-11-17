import { v4 as uuidv4 } from 'uuid';
import { Game } from '../models/Game.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';
import { chessGameManager } from './chessEngine.js';

class MatchmakingQueue {
  constructor() {
    this.queue = []; // Array of { socketId, user: { id, username, rating, avatar }, timeControl, joinedAt, ratingWindow, io }
    this.interval = null;
    this.startMatcher();
  }

  startMatcher() {
    if (this.interval) clearInterval(this.interval);
    this.interval = setInterval(() => {
      this.checkMatches();
    }, 1500);
  }

  addUser(socket, user, timeControl, io) {
    const userId = user.id || user._id;
    this.removeUser(userId); // Remove any existing entry

    const sanitizedUser = {
      ...user,
      id: userId,
      rating: Number(user.rating) || 1200,
      avatar: user.avatar || 'avatar-1'
    };

    const entry = {
      socketId: socket.id,
      user: sanitizedUser,
      timeControl: timeControl || { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 },
      joinedAt: Date.now(),
      ratingWindow: 100,
      io
    };

    this.queue.push(entry);
    socket.emit('matchmaking:searching', {
      timeControl: entry.timeControl,
      rating: sanitizedUser.rating,
      queueSize: this.queue.length
    });

    // Check immediately
    this.checkMatches();
  }

  removeUser(userId) {
    const idx = this.queue.findIndex(e => e.user.id === userId || e.user._id === userId);
    if (idx !== -1) {
      this.queue.splice(idx, 1);
      return true;
    }
    return false;
  }

  removeBySocketId(socketId) {
    const idx = this.queue.findIndex(e => e.socketId === socketId);
    if (idx !== -1) {
      this.queue.splice(idx, 1);
      return true;
    }
    return false;
  }

  async checkMatches() {
    if (this.queue.length === 0) return;

    const now = Date.now();

    // 1. Expand search window for older requests
    for (const entry of this.queue) {
      const secondsWaiting = Math.floor((now - entry.joinedAt) / 1000);
      entry.ratingWindow = Math.min(800, 100 + secondsWaiting * 40);
    }

    // 2. Try to pair compatible human players first
    if (this.queue.length >= 2) {
      for (let i = 0; i < this.queue.length; i++) {
        for (let j = i + 1; j < this.queue.length; j++) {
          const p1 = this.queue[i];
          const p2 = this.queue[j];

          // Must have matching or compatible timeControl type
          if (p1.timeControl.type === p2.timeControl.type) {
            const r1 = Number(p1.user.rating) || 1200;
            const r2 = Number(p2.user.rating) || 1200;
            const ratingDiff = Math.abs(r1 - r2);
            const maxAllowedDiff = Math.max(p1.ratingWindow, p2.ratingWindow);

            if (ratingDiff <= maxAllowedDiff) {
              // Match found between two players!
              this.queue.splice(j, 1);
              this.queue.splice(i, 1);
              await this.createMatch(p1, p2);
              return;
            }
          }
        }
      }
    }

    // 3. If a player has waited >= 1.5 seconds and no human matched, pair with an active online challenger
    const WAITING_THRESHOLD_MS = 1500;
    for (let i = 0; i < this.queue.length; i++) {
      const entry = this.queue[i];
      if (now - entry.joinedAt >= WAITING_THRESHOLD_MS) {
        this.queue.splice(i, 1);
        await this.pairWithOnlineChallenger(entry);
        return;
      }
    }
  }

  async pairWithOnlineChallenger(playerEntry) {
    const contenders = [
      { username: 'AetherKnight', ratingOffset: 25, avatar: 'avatar-1' },
      { username: 'ValkyrieGambit', ratingOffset: -15, avatar: 'avatar-3' },
      { username: 'NeoMorph_GM', ratingOffset: 35, avatar: 'avatar-4' },
      { username: 'SilverRook_99', ratingOffset: -30, avatar: 'avatar-5' },
      { username: 'CheckmateOracle', ratingOffset: 10, avatar: 'avatar-2' },
      { username: 'HyperBullet_Pro', ratingOffset: -20, avatar: 'avatar-1' },
      { username: 'ZenMaster_Chess', ratingOffset: 40, avatar: 'avatar-3' }
    ];

    const pick = contenders[Math.floor(Math.random() * contenders.length)];
    const playerRating = Number(playerEntry.user.rating) || 1200;
    const opponentRating = Math.max(800, playerRating + pick.ratingOffset);

    const opponentEntry = {
      socketId: null,
      user: {
        id: `bot_${pick.username.toLowerCase()}`,
        username: pick.username,
        rating: opponentRating,
        avatar: pick.avatar,
        isBot: true
      },
      timeControl: playerEntry.timeControl,
      io: playerEntry.io
    };

    await this.createMatch(playerEntry, opponentEntry);
  }

  async createMatch(p1, p2) {
    const gameId = `game_${uuidv4().substring(0, 10)}`;
    const p1IsWhite = Math.random() > 0.5;

    const white = p1IsWhite ? p1.user : p2.user;
    const black = p1IsWhite ? p2.user : p1.user;
    const timeControl = p1.timeControl;

    const gameData = {
      id: gameId,
      whitePlayer: {
        id: white.id || white._id,
        username: white.username,
        rating: Number(white.rating) || 1200,
        avatar: white.avatar || 'avatar-1',
        isBot: !!white.isBot
      },
      blackPlayer: {
        id: black.id || black._id,
        username: black.username,
        rating: Number(black.rating) || 1200,
        avatar: black.avatar || 'avatar-2',
        isBot: !!black.isBot
      },
      status: 'active',
      timeControl,
      whiteTimeLeft: timeControl.initialSeconds * 1000,
      blackTimeLeft: timeControl.initialSeconds * 1000,
      startedAt: new Date()
    };

    if (isDbConnected()) {
      try {
        await Game.create(gameData);
      } catch (err) {
        console.warn('[Matchmaking] Mongo save warning:', err.message);
      }
    }
    await memoryStore.createGame(gameData);

    // Initialize in active session manager
    const io = p1.io || p2.io;
    const session = await chessGameManager.getOrCreateSession(gameId, io);

    // Notify player 1
    if (p1.socketId && io) {
      io.to(p1.socketId).emit('matchmaking:matched', {
        gameId,
        color: p1IsWhite ? 'white' : 'black',
        opponent: p2.user,
        timeControl
      });
    }

    // Notify player 2 if human
    if (p2.socketId && !p2.user.isBot && io) {
      io.to(p2.socketId).emit('matchmaking:matched', {
        gameId,
        color: !p1IsWhite ? 'white' : 'black',
        opponent: p1.user,
        timeControl
      });
    }

    // If White is a bot/challenger, schedule their opening move
    if (session.status === 'active' && session.turn === 'w' && session.whitePlayer?.isBot) {
      setTimeout(() => session.scheduleBotMove(), 800);
    }
  }
}

export const matchmakingQueue = new MatchmakingQueue();
export default matchmakingQueue;
