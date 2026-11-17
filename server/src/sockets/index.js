import { Server } from 'socket.io';
import { socketAuth } from '../middleware/auth.js';
import { chessGameManager } from './chessEngine.js';
import { matchmakingQueue } from './matchmakingQueue.js';
import { registerChatHandlers } from './chatSocket.js';
import { Game } from '../models/Game.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';

export function initializeSockets(httpServer) {
  const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

  const io = new Server(httpServer, {
    cors: {
      origin: true,
      methods: ['GET', 'POST'],
      credentials: true
    },
    pingTimeout: 30000,
    pingInterval: 15000
  });

  // Attach auth middleware
  io.use(socketAuth);

  io.on('connection', (socket) => {
    const user = socket.data.user || {
      id: `guest_${socket.id.substring(0, 5)}`,
      username: 'Guest',
      rating: 1200
    };
    const userId = user.id || user._id;

    // Join User-specific notification room
    if (userId) {
      socket.join(`user:${userId}`);
    }

    // 1. Join Game Room
    socket.on('game:join', async ({ gameId, roomCode }) => {
      try {
        const targetId = gameId || roomCode;
        if (!targetId) return;

        const session = await chessGameManager.getOrCreateSession(targetId, io);
        if (!session) {
          socket.emit('game:error', { message: 'Game session not found.' });
          return;
        }

        socket.join(session.id);
        socket.data.currentGameId = session.id;

        // Check if user is a player in this game or a spectator
        const uidStr = userId ? userId.toString() : null;
        const isWhite = !!(session.whitePlayer?.id && session.whitePlayer.id.toString() === uidStr);
        const isBlack = !!(session.blackPlayer?.id && session.blackPlayer.id.toString() === uidStr);

        // Handle private room: if a seat is open and this user is joining, seat them!
        if (!isWhite && !isBlack) {
          if (!session.whitePlayer) {
            session.whitePlayer = { id: userId, username: user.username, rating: user.rating, avatar: user.avatar };
          } else if (!session.blackPlayer && !session.whitePlayer.isBot) {
            session.blackPlayer = { id: userId, username: user.username, rating: user.rating, avatar: user.avatar };
            // If both seats are now filled, start game!
            if (session.status === 'waiting') {
              session.status = 'active';
              session.startClock();
              const socketsInRoom = await io.in(session.id).fetchSockets();
              for (const s of socketsInRoom) {
                const sUid = s.data?.userId || s.data?.user?.id;
                s.emit('game:started', session.getStateForClient(sUid));
              }
            }
          } else {
            session.spectators.set(socket.id, user);
          }
        }

        // Send authoritative state to client
        socket.emit('game:state', session.getStateForClient(userId));

        // Notify room of connection status
        io.to(session.id).emit('game:player_connected', {
          userId,
          username: user.username,
          spectatorsCount: session.spectators.size
        });
      } catch (err) {
        console.error('[Socket game:join Error]:', err);
        socket.emit('game:error', { message: 'Failed to join game session.' });
      }
    });

    // Add Bot Opponent
    socket.on('game:add_bot', async ({ gameId, difficulty }) => {
      try {
        const session = chessGameManager.getSession(gameId);
        if (session) {
          session.addBotOpponent(difficulty || 'Grandmaster');
          io.to(session.id).emit('game:state', session.getStateForClient(userId));
        }
      } catch (err) {
        console.error('[Socket game:add_bot Error]:', err);
      }
    });

    // Start Solo Practice
    socket.on('game:start_solo', async ({ gameId }) => {
      try {
        const session = chessGameManager.getSession(gameId);
        if (session) {
          if (!session.blackPlayer) {
            session.blackPlayer = { id: userId, username: `${user.username} (Black)`, rating: user.rating, avatar: 'avatar-2' };
          }
          session.status = 'active';
          io.to(session.id).emit('game:state', session.getStateForClient(userId));
        }
      } catch (err) {
        console.error('[Socket game:start_solo Error]:', err);
      }
    });

    // 2. Submit Move
    socket.on('game:move', async ({ gameId, from, to, promotion }) => {
      try {
        let session = chessGameManager.getSession(gameId);
        if (!session) {
          session = await chessGameManager.getOrCreateSession(gameId, io);
        }
        if (!session) {
          socket.emit('game:error', { message: 'Active game session not found.' });
          return;
        }

        const result = await session.makeMove(userId, { from, to, promotion });
        if (!result.success) {
          socket.emit('game:move_rejected', { error: result.error });
        }
      } catch (err) {
        console.error('[Socket game:move Error]:', err);
        socket.emit('game:error', { message: 'Move processing error.' });
      }
    });

    // 3. Offer Draw
    socket.on('game:offer_draw', async ({ gameId }) => {
      const session = chessGameManager.getSession(gameId);
      if (session) {
        await session.offerDraw(userId);
      }
    });

    // 4. Respond to Draw Offer
    socket.on('game:respond_draw', async ({ gameId, accept }) => {
      const session = chessGameManager.getSession(gameId);
      if (session) {
        await session.respondDraw(userId, accept);
      }
    });

    // 5. Resign
    socket.on('game:resign', async ({ gameId }) => {
      const session = chessGameManager.getSession(gameId);
      if (session) {
        await session.resign(userId);
      }
    });

    // 6. Request Rematch
    socket.on('game:rematch_request', async ({ gameId }) => {
      const session = chessGameManager.getSession(gameId);
      if (session) {
        io.to(session.id).emit('game:rematch_offered', {
          offeredBy: userId,
          offeredByName: user.username
        });
      }
    });

    // 7. Accept Rematch
    socket.on('game:rematch_accept', async ({ gameId }) => {
      const session = chessGameManager.getSession(gameId);
      if (!session) return;

      // Swap colors for rematch
      const newGameId = `game_rematch_${Date.now()}`;
      const newGameData = {
        id: newGameId,
        whitePlayer: session.blackPlayer,
        blackPlayer: session.whitePlayer,
        timeControl: session.timeControl,
        whiteTimeLeft: session.timeControl.initialSeconds * 1000,
        blackTimeLeft: session.timeControl.initialSeconds * 1000,
        status: 'active'
      };

      if (isDbConnected()) {
        await Game.create(newGameData);
      } else {
        await memoryStore.createGame(newGameData);
      }

      await chessGameManager.getOrCreateSession(newGameId, io);

      io.to(session.id).emit('game:rematch_started', {
        newGameId
      });
    });

    // 8. Matchmaking
    socket.on('matchmaking:join', (data) => {
      const timeControl = data?.timeControl;
      matchmakingQueue.addUser(socket, user, timeControl, io);
    });

    socket.on('matchmaking:cancel', () => {
      matchmakingQueue.removeUser(userId);
      socket.emit('matchmaking:cancelled');
    });

    // Register Chat
    registerChatHandlers(io, socket);

    // Disconnect cleanup
    socket.on('disconnect', () => {
      matchmakingQueue.removeBySocketId(socket.id);

      if (socket.data.currentGameId) {
        const session = chessGameManager.getSession(socket.data.currentGameId);
        if (session) {
          session.spectators.delete(socket.id);
          io.to(session.id).emit('game:player_disconnected', {
            userId,
            username: user.username,
            spectatorsCount: session.spectators.size
          });
        }
      }
    });
  });

  return io;
}
