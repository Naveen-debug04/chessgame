import mongoose from 'mongoose';
import { Game } from '../models/Game.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';
import { chessGameManager } from '../sockets/chessEngine.js';
import { v4 as uuidv4 } from 'uuid';

export async function getGame(req, res, next) {
  try {
    const { id } = req.params;

    let game = null;
    if (isDbConnected()) {
      try {
        const query = {
          $or: [
            { id: id },
            ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: id }] : []),
            { roomCode: id.toUpperCase() }
          ]
        };
        if (query.$or.length > 0) {
          game = await Game.findOne(query);
        }
      } catch (err) {
        console.warn('[getGame] DB query warning:', err.message);
      }
    }

    if (!game) {
      game = await memoryStore.getGameById(id);
      if (!game) {
        // Check by roomCode
        for (const g of memoryStore.games.values()) {
          if (g.roomCode === id.toUpperCase()) {
            game = g;
            break;
          }
        }
      }
    }

    if (!game) {
      return res.status(404).json({ success: false, message: 'Game not found.' });
    }

    return res.status(200).json({ success: true, game });
  } catch (error) {
    next(error);
  }
}

export async function getHistory(req, res, next) {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;
    const limit = parseInt(req.query.limit) || 20;

    let games = [];
    if (isDbConnected()) {
      try {
        games = await Game.find({
          $or: [{ 'whitePlayer.id': userId }, { 'blackPlayer.id': userId }],
          status: 'completed'
        }).sort({ completedAt: -1 }).limit(limit);
      } catch (err) {
        console.warn('[getHistory] DB query warning:', err.message);
      }
    }

    if (!games || games.length === 0) {
      games = await memoryStore.getGamesByUserId(userId, limit);
    }

    return res.status(200).json({ success: true, count: games.length, games });
  } catch (error) {
    next(error);
  }
}

export async function createPrivateRoom(req, res, next) {
  try {
    const user = req.user;
    const userId = user._id ? user._id.toString() : user.id;
    const { colorPreference = 'random', timeControl = { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 } } = req.body;

    // Generate unique 6-character room code
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const gameId = `room_${uuidv4().substring(0, 8)}`;

    const choosesWhite = colorPreference === 'white' ? true :
                         colorPreference === 'black' ? false :
                         Math.random() > 0.5;

    const gameData = {
      id: gameId,
      roomCode,
      isPrivate: true,
      status: 'waiting',
      timeControl,
      whiteTimeLeft: timeControl.initialSeconds * 1000,
      blackTimeLeft: timeControl.initialSeconds * 1000,
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      currentFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      whitePlayer: choosesWhite ? { id: userId, username: user.username, rating: user.rating, avatar: user.avatar } : null,
      blackPlayer: !choosesWhite ? { id: userId, username: user.username, rating: user.rating, avatar: user.avatar } : null,
      startedAt: new Date()
    };

    let game;
    if (isDbConnected()) {
      try {
        game = await Game.create(gameData);
      } catch (err) {
        console.warn('[createPrivateRoom] DB warning, saving to memoryStore:', err.message);
      }
    }

    if (!game) {
      game = await memoryStore.createGame(gameData);
    } else {
      await memoryStore.createGame({ ...gameData, id: gameId });
      if (game._id) {
        await memoryStore.createGame({ ...gameData, id: game._id.toString(), _id: game._id.toString() });
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Private arena ready.',
      roomCode,
      gameId: gameId,
      game
    });
  } catch (error) {
    next(error);
  }
}

export async function createBotMatch(req, res, next) {
  try {
    const user = req.user;
    const userId = user._id ? user._id.toString() : user.id;
    const { difficulty = 'Intermediate', userColor = 'white', timeControl = { name: 'Blitz 5+0', type: 'blitz', initialSeconds: 300, incrementSeconds: 0 } } = req.body;

    const botRatings = {
      Novice: 1000,
      Intermediate: 1500,
      Master: 2000,
      Grandmaster: 2500
    };

    const botRating = botRatings[difficulty] || 1500;
    const botUser = {
      id: `bot_${difficulty.toLowerCase()}`,
      username: `CHESSVERSE-AI (${difficulty})`,
      rating: botRating,
      avatar: 'avatar-6',
      title: 'AI'
    };

    const isWhite = userColor === 'white' || (userColor === 'random' && Math.random() > 0.5);
    const gameId = `bot_${uuidv4().substring(0, 8)}`;

    const gameData = {
      id: gameId,
      status: 'active',
      timeControl,
      whiteTimeLeft: timeControl.initialSeconds * 1000,
      blackTimeLeft: timeControl.initialSeconds * 1000,
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      currentFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      whitePlayer: isWhite ? { id: userId, username: user.username, rating: user.rating, avatar: user.avatar } : botUser,
      blackPlayer: !isWhite ? { id: userId, username: user.username, rating: user.rating, avatar: user.avatar } : botUser,
      startedAt: new Date()
    };

    let game;
    if (isDbConnected()) {
      try {
        game = await Game.create(gameData);
      } catch (err) {
        console.warn('[createBotMatch] DB warning, saving to memoryStore:', err.message);
      }
    }

    if (!game) {
      game = await memoryStore.createGame(gameData);
    } else {
      await memoryStore.createGame({ ...gameData, id: gameId });
      if (game._id) {
        await memoryStore.createGame({ ...gameData, id: game._id.toString(), _id: game._id.toString() });
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Bot arena initiated.',
      gameId: gameId,
      game
    });
  } catch (error) {
    next(error);
  }
}

export async function getAnalysis(req, res, next) {
  try {
    const { id } = req.params;

    let game = null;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      try {
        game = await Game.findById(id);
      } catch (err) {
        console.warn('[getAnalysis] DB query warning:', err.message);
      }
    }

    if (!game) {
      game = await memoryStore.getGameById(id);
    }

    if (!game) {
      return res.status(404).json({ success: false, message: 'Game replay not found.' });
    }

    return res.status(200).json({
      success: true,
      analysis: {
        gameId: game._id || game.id,
        whitePlayer: game.whitePlayer,
        blackPlayer: game.blackPlayer,
        result: game.result,
        terminationReason: game.terminationReason,
        moves: game.moves,
        pgn: game.pgn,
        timeControl: game.timeControl,
        date: game.completedAt || game.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getOnlinePlayers(req, res, next) {
  try {
    const currentUserId = req.user ? (req.user._id ? req.user._id.toString() : req.user.id) : null;

    let players = [];
    if (isDbConnected()) {
      try {
        const dbUsers = await User.find({})
          .select('username avatar title rating bulletRating blitzRating rapidRating gamesPlayed wins losses draws status')
          .limit(20);
        players = dbUsers.map(u => ({
          id: u._id.toString(),
          username: u.username,
          avatar: u.avatar || 'avatar-1',
          title: u.title || '',
          rating: u.rating || 1200,
          gamesPlayed: u.gamesPlayed || 0,
          wins: u.wins || 0,
          losses: u.losses || 0,
          status: 'online'
        }));
      } catch (err) {
        console.warn('[getOnlinePlayers] DB query warning:', err.message);
      }
    }

    if (!players || players.length === 0) {
      const allUsers = Array.from(memoryStore.users.values());
      players = allUsers.map(u => ({
        id: u._id ? u._id.toString() : u.id,
        username: u.username,
        avatar: u.avatar || 'avatar-1',
        title: u.title || '',
        rating: u.rating || 1200,
        gamesPlayed: u.gamesPlayed || 0,
        wins: u.wins || 0,
        losses: u.losses || 0,
        status: 'online'
      }));
    }

    // Include seed Grandmasters / contenders if list is small
    const seedPool = [
      { id: 'bot_aetherknight', username: 'AetherKnight', title: 'IM', rating: 2340, avatar: 'avatar-1', status: 'online', gamesPlayed: 142, wins: 98, losses: 31, draws: 13, isBot: true },
      { id: 'bot_valkyriegambit', username: 'ValkyrieGambit', title: 'FM', rating: 2185, avatar: 'avatar-2', status: 'online', gamesPlayed: 110, wins: 72, losses: 26, draws: 12, isBot: true },
      { id: 'bot_shadowbishop', username: 'ShadowBishop', title: 'CM', rating: 1940, avatar: 'avatar-3', status: 'online', gamesPlayed: 85, wins: 51, losses: 25, draws: 9, isBot: true },
      { id: 'bot_zenithqueen', username: 'ZenithQueen', title: 'WGM', rating: 2410, avatar: 'avatar-4', status: 'online', gamesPlayed: 204, wins: 154, losses: 32, draws: 18, isBot: true },
      { id: 'bot_magnusfan_99', username: 'MagnusFan_99', title: '', rating: 1420, avatar: 'avatar-5', status: 'online', gamesPlayed: 45, wins: 28, losses: 14, draws: 3, isBot: true },
      { id: 'bot_hyperbullet', username: 'HyperBullet', title: '', rating: 1350, avatar: 'avatar-6', status: 'online', gamesPlayed: 39, wins: 21, losses: 15, draws: 3, isBot: true },
      { id: 'bot_neomorph', username: 'NeoMorph', title: 'GM', rating: 2520, avatar: 'avatar-1', status: 'online', gamesPlayed: 180, wins: 140, losses: 25, draws: 15, isBot: true },
      { id: 'bot_silverrook', username: 'SilverRook', title: '', rating: 1280, avatar: 'avatar-2', status: 'online', gamesPlayed: 52, wins: 30, losses: 18, draws: 4, isBot: true }
    ];

    seedPool.forEach(c => {
      if (!players.some(p => p.username.toLowerCase() === c.username.toLowerCase())) {
        players.push(c);
      }
    });

    const filtered = players.filter(p => p.id !== currentUserId && p.username !== req.user?.username);

    return res.status(200).json({ success: true, count: filtered.length, players: filtered });
  } catch (error) {
    next(error);
  }
}

export async function createChallengeMatch(req, res, next) {
  try {
    const user = req.user;
    const userId = user._id ? user._id.toString() : user.id;
    const {
      opponentId,
      opponentUsername,
      opponentRating,
      opponentAvatar,
      opponentTitle,
      timeControl = { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 },
      colorPreference = 'random'
    } = req.body;

    let opponent = null;
    if (opponentId) {
      if (isDbConnected() && mongoose.Types.ObjectId.isValid(opponentId)) {
        opponent = await User.findById(opponentId);
      }
      if (!opponent) {
        opponent = await memoryStore.findUserById(opponentId);
      }
    }
    if (!opponent && opponentUsername) {
      if (isDbConnected()) {
        opponent = await User.findOne({ username: opponentUsername });
      }
      if (!opponent) {
        opponent = await memoryStore.findUserByUsername(opponentUsername);
      }
    }

    const isSeededBot = !opponent || opponentId?.startsWith('bot_') || opponentUsername === 'AetherKnight' || opponentUsername === 'ValkyrieGambit' || opponentUsername === 'ShadowBishop' || opponentUsername === 'ZenithQueen';

    const oppUsername = opponent?.username || opponentUsername || 'Grandmaster_Alex';
    const oppRating = opponent?.rating || Number(opponentRating) || 1500;
    const oppAvatar = opponent?.avatar || opponentAvatar || 'avatar-2';
    const oppId = opponent?._id ? opponent._id.toString() : (opponent?.id || opponentId || `bot_${oppUsername.toLowerCase()}`);

    const choosesWhite = colorPreference === 'white' ? true :
                         colorPreference === 'black' ? false :
                         Math.random() > 0.5;

    const gameId = `match_${uuidv4().substring(0, 10)}`;

    const gameData = {
      id: gameId,
      status: 'active',
      timeControl,
      whiteTimeLeft: timeControl.initialSeconds * 1000,
      blackTimeLeft: timeControl.initialSeconds * 1000,
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      currentFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      whitePlayer: choosesWhite
        ? { id: userId, username: user.username, rating: Number(user.rating) || 1200, avatar: user.avatar || 'avatar-1', isBot: false }
        : { id: oppId, username: oppUsername, rating: oppRating, avatar: oppAvatar, isBot: isSeededBot },
      blackPlayer: !choosesWhite
        ? { id: userId, username: user.username, rating: Number(user.rating) || 1200, avatar: user.avatar || 'avatar-1', isBot: false }
        : { id: oppId, username: oppUsername, rating: oppRating, avatar: oppAvatar, isBot: isSeededBot },
      startedAt: new Date()
    };

    if (isDbConnected()) {
      try {
        await Game.create(gameData);
      } catch (err) {
        console.warn('[createChallengeMatch] DB save warning:', err.message);
      }
    }
    await memoryStore.createGame(gameData);

    const io = req.app.get('io');
    const session = await chessGameManager.getOrCreateSession(gameId, io);

    // If White is bot/opponent, trigger opening move
    if (session.status === 'active' && session.turn === 'w' && session.whitePlayer?.isBot) {
      setTimeout(() => session.scheduleBotMove(), 800);
    }

    return res.status(201).json({
      success: true,
      message: 'Challenge accepted! Arena ready.',
      gameId,
      color: choosesWhite ? 'white' : 'black',
      opponent: {
        id: oppId,
        username: oppUsername,
        rating: oppRating,
        avatar: oppAvatar,
        title: opponentTitle || ''
      },
      timeControl
    });
  } catch (error) {
    next(error);
  }
}
