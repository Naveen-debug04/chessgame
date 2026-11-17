import mongoose from 'mongoose';
import { Chess } from 'chess.js';
import { Game } from '../models/Game.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';
import { calculateMatchRatings } from '../utils/elo.js';

/**
 * Server-Authoritative Active Games Manager
 * Keeps authoritative chess.js instance and synchronized clocks
 */
class ActiveGameSession {
  constructor(gameData, io) {
    this.io = io;
    this.id = gameData.id || (gameData._id ? gameData._id.toString() : '');
    this.roomCode = gameData.roomCode;
    this.chess = new Chess(gameData.currentFen || undefined);

    this.whitePlayer = gameData.whitePlayer || null;
    this.blackPlayer = gameData.blackPlayer || null;
    this.status = gameData.status || 'waiting'; // waiting, active, completed, aborted
    this.timeControl = gameData.timeControl || { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 };

    this.whiteTimeLeft = gameData.whiteTimeLeft !== undefined ? gameData.whiteTimeLeft : this.timeControl.initialSeconds * 1000;
    this.blackTimeLeft = gameData.blackTimeLeft !== undefined ? gameData.blackTimeLeft : this.timeControl.initialSeconds * 1000;

    this.turn = this.chess.turn(); // 'w' or 'b'
    this.gameVersion = gameData.gameVersion || 0;
    this.moves = gameData.moves || [];
    this.lastMoveTimestamp = Date.now();
    this.drawOfferedBy = null;
    this.clockInterval = null;
    this.isResultProcessed = false;
    this.spectators = new Map(); // socketId -> user

    if (this.status === 'active' && this.timeControl.type !== 'untimed') {
      this.startClock();
    }
    const currentTurnBot = this.turn === 'w' ? this.whitePlayer?.isBot : this.blackPlayer?.isBot;
    if (this.status === 'active' && currentTurnBot) {
      setTimeout(() => this.scheduleBotMove(), 600);
    }
  }

  startClock() {
    if (this.clockInterval) clearInterval(this.clockInterval);
    this.lastMoveTimestamp = Date.now();

    this.clockInterval = setInterval(() => {
      if (this.status !== 'active' || this.isResultProcessed) {
        clearInterval(this.clockInterval);
        return;
      }

      const now = Date.now();
      const elapsed = now - this.lastMoveTimestamp;
      this.lastMoveTimestamp = now;

      if (this.turn === 'w') {
        this.whiteTimeLeft = Math.max(0, this.whiteTimeLeft - elapsed);
        if (this.whiteTimeLeft <= 0) {
          this.handleTimeout('w');
        }
      } else {
        this.blackTimeLeft = Math.max(0, this.blackTimeLeft - elapsed);
        if (this.blackTimeLeft <= 0) {
          this.handleTimeout('b');
        }
      }

      // Broadcast periodic clock sync
      if (this.io) {
        this.io.to(this.id).emit('game:clocks', {
          whiteTimeLeft: this.whiteTimeLeft,
          blackTimeLeft: this.blackTimeLeft,
          turn: this.turn
        });
      }
    }, 1000);
  }

  stopClock() {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }

  async handleTimeout(colorThatRanOutOfTime) {
    this.stopClock();
    const winnerColor = colorThatRanOutOfTime === 'w' ? 'black' : 'white';
    await this.endGame(winnerColor, 'timeout');
  }

  async makeMove(userId, moveData) {
    if (this.status !== 'active') {
      return { success: false, error: 'Game is not in active state.' };
    }

    if (this.isResultProcessed) {
      return { success: false, error: 'Game has already ended.' };
    }

    // Determine expected player for current turn
    const isBotMatch = !!(this.blackPlayer?.isBot || this.whitePlayer?.isBot);
    const isSoloMatch = this.whitePlayer?.id === this.blackPlayer?.id || !this.blackPlayer || this.id.startsWith('local_');

    if (!isBotMatch && !isSoloMatch) {
      const expectedUserId = this.turn === 'w' ? this.whitePlayer?.id : this.blackPlayer?.id;
      if (expectedUserId && userId && userId !== expectedUserId) {
        return { success: false, error: 'It is not your turn.' };
      }
    } else if (isBotMatch) {
      // In a bot match, verify the turn belongs to human, not bot
      const currentTurnColor = this.turn === 'w' ? 'white' : 'black';
      const botPlayer = this.blackPlayer?.isBot ? this.blackPlayer : this.whitePlayer;
      const botColor = this.blackPlayer?.isBot ? 'black' : 'white';
      if (currentTurnColor === botColor && userId !== botPlayer?.id && !userId?.startsWith('bot_') && userId !== 'bot_chessverse_ai') {
        return { success: false, error: 'Waiting for computer move.' };
      }
    }

    // Deduct elapsed time before processing move
    if (this.timeControl.type !== 'untimed') {
      const now = Date.now();
      const elapsed = now - this.lastMoveTimestamp;
      if (this.turn === 'w') {
        this.whiteTimeLeft = Math.max(0, this.whiteTimeLeft - elapsed);
        // Add increment
        if (this.timeControl.incrementSeconds > 0) {
          this.whiteTimeLeft += this.timeControl.incrementSeconds * 1000;
        }
      } else {
        this.blackTimeLeft = Math.max(0, this.blackTimeLeft - elapsed);
        if (this.timeControl.incrementSeconds > 0) {
          this.blackTimeLeft += this.timeControl.incrementSeconds * 1000;
        }
      }
      this.lastMoveTimestamp = now;
    }

    // Validate legal move with chess.js
    let moveResult;
    try {
      moveResult = this.chess.move({
        from: moveData.from,
        to: moveData.to,
        promotion: moveData.promotion || 'q'
      });
    } catch (err) {
      return { success: false, error: 'Illegal move: ' + err.message };
    }

    if (!moveResult) {
      return { success: false, error: 'Illegal move submitted.' };
    }

    // Clear any pending draw offer on move
    this.drawOfferedBy = null;

    // Increment game version
    this.gameVersion += 1;
    this.turn = this.chess.turn();

    const moveRecord = {
      from: moveResult.from,
      to: moveResult.to,
      promotion: moveResult.promotion,
      san: moveResult.san,
      piece: moveResult.piece,
      color: moveResult.color,
      fen: this.chess.fen(),
      timestamp: new Date(),
      whiteTimeLeft: this.whiteTimeLeft,
      blackTimeLeft: this.blackTimeLeft
    };
    this.moves.push(moveRecord);

    // Check game termination conditions
    let gameOver = false;
    let result = '*';
    let terminationReason = 'in_progress';

    if (this.chess.isCheckmate()) {
      gameOver = true;
      result = moveResult.color === 'w' ? 'white' : 'black';
      terminationReason = 'checkmate';
    } else if (this.chess.isStalemate()) {
      gameOver = true;
      result = 'draw';
      terminationReason = 'stalemate';
    } else if (this.chess.isThreefoldRepetition()) {
      gameOver = true;
      result = 'draw';
      terminationReason = 'threefold_repetition';
    } else if (this.chess.isInsufficientMaterial()) {
      gameOver = true;
      result = 'draw';
      terminationReason = 'insufficient_material';
    }

    const payload = {
      gameId: this.id,
      move: moveRecord,
      fen: this.chess.fen(),
      turn: this.turn,
      inCheck: this.chess.inCheck(),
      isCheckmate: this.chess.isCheckmate(),
      isDraw: this.chess.isDraw(),
      gameVersion: this.gameVersion,
      whiteTimeLeft: this.whiteTimeLeft,
      blackTimeLeft: this.blackTimeLeft,
      pgn: this.chess.pgn()
    };

    // Broadcast move to room
    if (this.io) {
      this.io.to(this.id).emit('game:move', payload);
    }

    if (gameOver) {
      await this.endGame(result, terminationReason);
    } else {
      // Save game state asynchronously
      this.persistGameState();
      // If next turn is bot, schedule bot move!
      this.scheduleBotMove();
    }

    return { success: true, payload };
  }

  scheduleBotMove() {
    if (this.status !== 'active' || this.isResultProcessed) return;

    const botPlayer = this.turn === 'w' ? this.whitePlayer : this.blackPlayer;
    if (!botPlayer?.isBot) return;

    const delay = Math.floor(Math.random() * 400) + 400; // 400-800ms natural delay
    setTimeout(async () => {
      if (this.status !== 'active' || this.isResultProcessed) return;
      const currentExpected = this.turn === 'w' ? this.whitePlayer : this.blackPlayer;
      if (!currentExpected?.isBot) return;

      const legalMoves = this.chess.moves({ verbose: true });
      if (legalMoves.length === 0) return;

      // Smart tactical move evaluation
      let bestMove = legalMoves[0];
      let bestScore = -Infinity;

      const pieceValues = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
      const centerSquares = ['e4', 'd4', 'e5', 'd5', 'c4', 'c5', 'f4', 'f5'];

      for (const m of legalMoves) {
        let score = Math.random() * 30; // tactical variety
        if (m.captured) {
          score += (pieceValues[m.captured] || 100) * 1.5;
        }
        if (m.san.includes('#')) {
          score += 100000;
        } else if (m.san.includes('+')) {
          score += 70;
        }
        if (m.san === 'O-O' || m.san === 'O-O-O') {
          score += 50;
        }
        if (centerSquares.includes(m.to)) {
          score += 25;
        }
        if (m.promotion) {
          score += 850;
        }

        if (score > bestScore) {
          bestScore = score;
          bestMove = m;
        }
      }

      await this.makeMove(botPlayer.id, {
        from: bestMove.from,
        to: bestMove.to,
        promotion: bestMove.promotion || 'q'
      });
    }, delay);
  }

  addBotOpponent(difficulty = 'Grandmaster') {
    const isBotBlack = !!this.whitePlayer && !this.blackPlayer;
    const botUser = {
      id: 'bot_chessverse_ai',
      username: `CHESSVERSE Bot (${difficulty})`,
      rating: difficulty === 'Grandmaster' ? 2200 : difficulty === 'Tactical' ? 1800 : 1400,
      avatar: 'avatar-6',
      title: 'BOT',
      isBot: true
    };

    if (isBotBlack) {
      this.blackPlayer = botUser;
    } else {
      this.whitePlayer = botUser;
    }

    this.status = 'active';
    if (this.timeControl.type !== 'untimed') {
      this.startClock();
    }

    const state = this.getStateForClient();
    if (this.io) {
      this.io.to(this.id).emit('game:started', state);
    }

    if (this.turn === 'w' && this.whitePlayer?.isBot) {
      this.scheduleBotMove();
    }

    return state;
  }

  async offerDraw(userId) {
    if (this.status !== 'active') return { success: false, error: 'Game not active.' };
    if (userId !== this.whitePlayer?.id && userId !== this.blackPlayer?.id) {
      return { success: false, error: 'Spectators cannot offer draws.' };
    }

    this.drawOfferedBy = userId;
    this.io.to(this.id).emit('game:draw_offered', {
      offeredBy: userId,
      offeredByName: userId === this.whitePlayer?.id ? this.whitePlayer.username : this.blackPlayer.username
    });
    return { success: true };
  }

  async respondDraw(userId, accepted) {
    if (!this.drawOfferedBy) return { success: false, error: 'No active draw offer.' };
    if (this.drawOfferedBy === userId) return { success: false, error: 'Cannot accept own draw offer.' };

    if (accepted) {
      await this.endGame('draw', 'draw_agreement');
    } else {
      this.drawOfferedBy = null;
      this.io.to(this.id).emit('game:draw_declined', {
        declinedBy: userId
      });
    }
    return { success: true };
  }

  async resign(userId) {
    if (this.status !== 'active') return { success: false, error: 'Game not active.' };
    if (userId !== this.whitePlayer?.id && userId !== this.blackPlayer?.id) {
      return { success: false, error: 'Unauthorized.' };
    }

    const winnerColor = userId === this.whitePlayer?.id ? 'black' : 'white';
    await this.endGame(winnerColor, 'resignation');
    return { success: true };
  }

  async endGame(result, terminationReason) {
    if (this.isResultProcessed) return;
    this.isResultProcessed = true;
    this.status = 'completed';
    this.stopClock();

    const whiteRating = this.whitePlayer?.rating || 1200;
    const blackRating = this.blackPlayer?.rating || 1200;

    const ratingAdjustments = calculateMatchRatings(whiteRating, blackRating, result);

    const completedAt = new Date();
    const finalData = {
      result,
      terminationReason,
      completedAt,
      ratingChanges: ratingAdjustments,
      pgn: this.chess.pgn(),
      currentFen: this.chess.fen(),
      status: 'completed',
      whiteTimeLeft: this.whiteTimeLeft,
      blackTimeLeft: this.blackTimeLeft
    };

    // Update in-memory players and database idempotently
    await this.updatePlayerStats(result, ratingAdjustments);

    // Save final game record
    await this.persistFinalGame(finalData);

    // Broadcast Game Over
    if (this.io) {
      this.io.to(this.id).emit('game:over', {
        gameId: this.id,
        result,
        terminationReason,
        ratingChanges: ratingAdjustments,
        pgn: this.chess.pgn(),
        completedAt
      });
    }
  }

  async updatePlayerStats(result, ratingAdjustments) {
    const whiteWon = result === 'white';
    const blackWon = result === 'black';
    const isDraw = result === 'draw';

    // Update White
    if (this.whitePlayer?.id) {
      const updates = {
        rating: ratingAdjustments.white.newRating,
        $inc: {
          gamesPlayed: 1,
          wins: whiteWon ? 1 : 0,
          losses: blackWon ? 1 : 0,
          draws: isDraw ? 1 : 0
        }
      };

      if (isDbConnected() && mongoose.Types.ObjectId.isValid(this.whitePlayer.id)) {
        try {
          await User.findByIdAndUpdate(this.whitePlayer.id, updates);
        } catch (err) {
          console.warn('[chessEngine] DB update white rating warning:', err.message);
        }
      }
      const u = await memoryStore.findUserById(this.whitePlayer.id);
      if (u) {
        u.rating = ratingAdjustments.white.newRating;
        u.gamesPlayed += 1;
        if (whiteWon) u.wins += 1;
        if (blackWon) u.losses += 1;
        if (isDraw) u.draws += 1;
        await memoryStore.updateUser(this.whitePlayer.id, u);
      }
    }

    // Update Black
    if (this.blackPlayer?.id) {
      const updates = {
        rating: ratingAdjustments.black.newRating,
        $inc: {
          gamesPlayed: 1,
          wins: blackWon ? 1 : 0,
          losses: whiteWon ? 1 : 0,
          draws: isDraw ? 1 : 0
        }
      };

      if (isDbConnected() && mongoose.Types.ObjectId.isValid(this.blackPlayer.id)) {
        try {
          await User.findByIdAndUpdate(this.blackPlayer.id, updates);
        } catch (err) {
          console.warn('[chessEngine] DB update black rating warning:', err.message);
        }
      }
      const u = await memoryStore.findUserById(this.blackPlayer.id);
      if (u) {
        u.rating = ratingAdjustments.black.newRating;
        u.gamesPlayed += 1;
        if (blackWon) u.wins += 1;
        if (whiteWon) u.losses += 1;
        if (isDraw) u.draws += 1;
        await memoryStore.updateUser(this.blackPlayer.id, u);
      }
    }
  }

  async persistGameState() {
    const update = {
      currentFen: this.chess.fen(),
      moves: this.moves,
      pgn: this.chess.pgn(),
      turn: this.turn,
      gameVersion: this.gameVersion,
      whiteTimeLeft: this.whiteTimeLeft,
      blackTimeLeft: this.blackTimeLeft,
      lastMoveAt: new Date()
    };

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(this.id)) {
      try {
        await Game.findByIdAndUpdate(this.id, update);
      } catch (err) {
        console.warn('[chessEngine] DB persistGameState warning:', err.message);
      }
    }
    await memoryStore.updateGame(this.id, update);
  }

  async persistFinalGame(finalData) {
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(this.id)) {
      try {
        await Game.findByIdAndUpdate(this.id, finalData);
      } catch (err) {
        console.warn('[chessEngine] DB persistFinalGame warning:', err.message);
      }
    }
    await memoryStore.updateGame(this.id, finalData);
  }

  getStateForClient(forUserId = null) {
    let playerColor = null;
    const uidStr = forUserId ? forUserId.toString() : null;
    if (uidStr) {
      if (this.whitePlayer?.id && this.whitePlayer.id.toString() === uidStr) playerColor = 'white';
      else if (this.blackPlayer?.id && this.blackPlayer.id.toString() === uidStr) playerColor = 'black';
    }

    // If opponent is a bot or user is sole seated human, automatically assign color
    if (!playerColor) {
      if (this.blackPlayer?.isBot && !this.whitePlayer?.isBot) playerColor = 'white';
      else if (this.whitePlayer?.isBot && !this.blackPlayer?.isBot) playerColor = 'black';
      else if (this.whitePlayer && !this.blackPlayer) playerColor = 'white';
      else if (this.blackPlayer && !this.whitePlayer) playerColor = 'black';
    }

    return {
      gameId: this.id,
      roomCode: this.roomCode,
      status: this.status,
      whitePlayer: this.whitePlayer,
      blackPlayer: this.blackPlayer,
      playerColor, // 'white', 'black', or null (spectator)
      fen: this.chess.fen(),
      turn: this.turn,
      moves: this.moves,
      pgn: this.chess.pgn(),
      timeControl: this.timeControl,
      whiteTimeLeft: this.whiteTimeLeft,
      blackTimeLeft: this.blackTimeLeft,
      inCheck: this.chess.inCheck(),
      gameVersion: this.gameVersion,
      drawOfferedBy: this.drawOfferedBy,
      spectatorsCount: this.spectators.size,
      result: this.chess.isGameOver() ? (this.chess.isCheckmate() ? (this.turn === 'w' ? 'black' : 'white') : 'draw') : '*'
    };
  }
}

class ChessGameManager {
  constructor() {
    this.sessions = new Map(); // gameId -> ActiveGameSession
  }

  async getOrCreateSession(gameId, io) {
    if (!gameId) return null;

    const existing = this.getSession(gameId);
    if (existing) {
      if (io && !existing.io) existing.io = io;
      return existing;
    }

    // Load from DB or MemoryStore
    let gameData = null;
    if (isDbConnected()) {
      try {
        const query = {
          $or: [
            { id: gameId },
            ...(mongoose.Types.ObjectId.isValid(gameId) ? [{ _id: gameId }] : []),
            { roomCode: gameId.toUpperCase() }
          ]
        };
        const doc = await Game.findOne(query);
        if (doc) gameData = doc.toObject();
      } catch (err) {
        console.warn('[chessEngine] Game lookup warning:', err.message);
      }
    }

    if (!gameData) {
      gameData = await memoryStore.getGameById(gameId);
      if (!gameData) {
        for (const g of memoryStore.games.values()) {
          if (g.roomCode === gameId.toUpperCase() || g.id === gameId) {
            gameData = g;
            break;
          }
        }
      }
    }

    if (!gameData) {
      gameData = {
        id: gameId,
        roomCode: gameId.length <= 8 ? gameId.toUpperCase() : undefined,
        status: 'waiting',
        timeControl: { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 },
        whiteTimeLeft: 600000,
        blackTimeLeft: 600000
      };
      await memoryStore.createGame(gameData);
    }

    const session = new ActiveGameSession(gameData, io);
    this.sessions.set(session.id, session);
    if (session.roomCode) {
      this.sessions.set(session.roomCode, session);
    }
    return session;
  }

  getSession(gameId) {
    if (!gameId) return null;
    if (this.sessions.has(gameId)) {
      return this.sessions.get(gameId);
    }
    const upper = gameId.toUpperCase();
    for (const session of this.sessions.values()) {
      if (session.id === gameId || (session.roomCode && session.roomCode.toUpperCase() === upper)) {
        return session;
      }
    }
    return null;
  }
}

export const chessGameManager = new ChessGameManager();
export default chessGameManager;
