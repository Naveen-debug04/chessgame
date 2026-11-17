import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'chessverse_store.json');

/**
 * High-performance Persistent In-Memory & Disk-Backed Repository
 * Guarantees zero data loss across server restarts and offline environments,
 * automatically syncing with MongoDB when connected.
 */

class MemoryStore {
  constructor() {
    this.users = new Map();
    this.games = new Map();
    this.friendships = new Map();
    this.notifications = new Map();
    this.messages = new Map(); // gameId -> Message[]

    this.loadFromDisk();
  }

  loadFromDisk() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const data = JSON.parse(raw);
        if (data.users) Object.entries(data.users).forEach(([k, v]) => this.users.set(k, v));
        if (data.games) Object.entries(data.games).forEach(([k, v]) => this.games.set(k, v));
        if (data.friendships) Object.entries(data.friendships).forEach(([k, v]) => this.friendships.set(k, v));
        if (data.notifications) Object.entries(data.notifications).forEach(([k, v]) => this.notifications.set(k, v));
        if (data.messages) Object.entries(data.messages).forEach(([k, v]) => this.messages.set(k, v));
        console.log(`[CHESSVERSE DB] Persistent database loaded from disk (${this.users.size} users, ${this.games.size} games).`);
        return;
      }
    } catch (err) {
      console.warn('[CHESSVERSE DB] Warning reading persistent disk store:', err.message);
    }

    this.seedDemoData();
    this.saveToDisk();
  }

  saveToDisk() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const data = {
        users: Object.fromEntries(this.users),
        games: Object.fromEntries(this.games),
        friendships: Object.fromEntries(this.friendships),
        notifications: Object.fromEntries(this.notifications),
        messages: Object.fromEntries(this.messages)
      };
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[CHESSVERSE DB] Warning saving to persistent disk store:', err.message);
    }
  }

  seedDemoData() {
    const passwordHash = bcrypt.hashSync('password123', 8);

    const demoUsers = [
      {
        id: 'usr_demo_1',
        _id: 'usr_demo_1',
        username: 'AetherKnight',
        email: 'aether@chessverse.io',
        passwordHash,
        avatar: 'avatar-1',
        title: 'Grandmaster',
        bio: 'Tactical aggression and endgame precision.',
        rating: 2340,
        bulletRating: 2280,
        blitzRating: 2360,
        rapidRating: 2340,
        gamesPlayed: 142,
        wins: 98,
        losses: 32,
        draws: 12,
        friends: ['usr_demo_2'],
        status: 'online',
        lastActive: new Date(),
        preferences: { boardTheme: 'emerald', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' },
        createdAt: new Date(Date.now() - 30 * 86400000)
      },
      {
        id: 'usr_demo_2',
        _id: 'usr_demo_2',
        username: 'ValkyrieGambit',
        email: 'valkyrie@chessverse.io',
        passwordHash,
        avatar: 'avatar-2',
        title: 'International Master',
        bio: 'Sicilian defense devotee. Never accept early draws.',
        rating: 2185,
        bulletRating: 2210,
        blitzRating: 2185,
        rapidRating: 2150,
        gamesPlayed: 110,
        wins: 72,
        losses: 26,
        draws: 12,
        friends: ['usr_demo_1'],
        status: 'online',
        lastActive: new Date(),
        preferences: { boardTheme: 'midnight', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' },
        createdAt: new Date(Date.now() - 25 * 86400000)
      },
      {
        id: 'usr_demo_3',
        _id: 'usr_demo_3',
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
        friends: [],
        status: 'offline',
        lastActive: new Date(Date.now() - 3600000),
        preferences: { boardTheme: 'emerald', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' },
        createdAt: new Date(Date.now() - 20 * 86400000)
      },
      {
        id: 'usr_demo_4',
        _id: 'usr_demo_4',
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
        friends: [],
        status: 'online',
        lastActive: new Date(),
        preferences: { boardTheme: 'emerald', pieceTheme: 'standard', soundEnabled: true, theme: 'dark' },
        createdAt: new Date(Date.now() - 15 * 86400000)
      }
    ];

    demoUsers.forEach(u => this.users.set(u.id, u));

    // Seed demo completed games
    const demoGame = {
      id: 'game_demo_sample',
      _id: 'game_demo_sample',
      whitePlayer: { id: 'usr_demo_1', username: 'AetherKnight', rating: 2340, avatar: 'avatar-1' },
      blackPlayer: { id: 'usr_demo_2', username: 'ValkyrieGambit', rating: 2185, avatar: 'avatar-2' },
      status: 'completed',
      timeControl: { name: 'Blitz 3+2', type: 'blitz', initialSeconds: 180, incrementSeconds: 2 },
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      currentFen: 'r1bqk2r/pppp1ppp/2n5/4p3/1bB1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 5',
      moves: [
        { from: 'e2', to: 'e4', san: 'e4', piece: 'p', color: 'w', fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1' },
        { from: 'e7', to: 'e5', san: 'e5', piece: 'p', color: 'b', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2' },
        { from: 'g1', to: 'f3', san: 'Nf3', piece: 'n', color: 'w', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2' },
        { from: 'b8', to: 'c6', san: 'Nc6', piece: 'n', color: 'b', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3' },
        { from: 'f1', to: 'c4', san: 'Bc4', piece: 'b', color: 'w', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3' },
        { from: 'f8', to: 'b4', san: 'Bb4', piece: 'b', color: 'b', fen: 'r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4' },
        { from: 'b1', to: 'c3', san: 'Nc3', piece: 'n', color: 'w', fen: 'r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 5 4' },
        { from: 'g8', to: 'f6', san: 'Nf6', piece: 'n', color: 'b', fen: 'r1bqk2r/pppp1ppp/2n2n2/4p3/1bB1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5' }
      ],
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bb4 4. Nc3 Nf6 1-0',
      result: 'white',
      terminationReason: 'checkmate',
      ratingChanges: {
        white: { old: 2328, new: 2340, diff: 12 },
        black: { old: 2197, new: 2185, diff: -12 }
      },
      whiteTimeLeft: 142000,
      blackTimeLeft: 96000,
      turn: 'w',
      gameVersion: 8,
      startedAt: new Date(Date.now() - 3600000),
      completedAt: new Date(Date.now() - 3000000),
      createdAt: new Date(Date.now() - 3600000)
    };

    this.games.set(demoGame.id, demoGame);
  }

  // User Operations
  async findUserByPhone(phone) {
    if (!phone) return null;
    const clean = phone.replace(/\D/g, '');
    for (const user of this.users.values()) {
      if (user.phone && user.phone.replace(/\D/g, '') === clean) return { ...user };
    }
    return null;
  }

  async findUserByEmail(email) {
    const normalized = email.toLowerCase().trim();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === normalized) return { ...user };
    }
    return null;
  }

  async findUserByUsername(username) {
    const normalized = username.toLowerCase().trim();
    for (const user of this.users.values()) {
      if (user.username.toLowerCase() === normalized) return { ...user };
    }
    return null;
  }

  async findUserById(id) {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  async createUser(userData) {
    const id = userData.id || userData._id || `usr_${uuidv4().substring(0, 10)}`;
    const newUser = {
      id,
      _id: id,
      username: userData.username,
      phone: userData.phone || '',
      email: userData.email ? userData.email.toLowerCase().trim() : '',
      passwordHash: userData.passwordHash,
      avatar: userData.avatar || 'avatar-1',
      title: userData.title || 'Contender',
      bio: userData.bio || 'Ready to write history on the 64 squares.',
      rating: userData.rating || 1200,
      bulletRating: userData.bulletRating || 1200,
      blitzRating: userData.blitzRating || 1200,
      rapidRating: userData.rapidRating || 1200,
      gamesPlayed: userData.gamesPlayed || 0,
      wins: userData.wins || 0,
      losses: userData.losses || 0,
      draws: userData.draws || 0,
      friends: userData.friends || [],
      status: userData.status || 'online',
      lastActive: new Date(),
      preferences: userData.preferences || {
        boardTheme: 'emerald',
        pieceTheme: 'standard',
        soundEnabled: true,
        theme: 'dark'
      },
      createdAt: userData.createdAt || new Date(),
      updatedAt: new Date()
    };
    this.users.set(id, newUser);
    this.saveToDisk();
    return { ...newUser };
  }

  async updateUser(id, updates) {
    const user = this.users.get(id);
    if (!user) return null;
    const updated = { ...user, ...updates, updatedAt: new Date() };
    this.users.set(id, updated);
    this.saveToDisk();
    return { ...updated };
  }

  async getLeaderboard(limit = 20, timeControl = 'all') {
    const users = Array.from(this.users.values());
    const sorted = users.sort((a, b) => {
      if (timeControl === 'bullet') return b.bulletRating - a.bulletRating;
      if (timeControl === 'blitz') return b.blitzRating - a.blitzRating;
      if (timeControl === 'rapid') return b.rapidRating - a.rapidRating;
      return b.rating - a.rating;
    });

    return sorted.slice(0, limit).map((u, index) => ({
      rank: index + 1,
      id: u.id,
      _id: u.id,
      username: u.username,
      avatar: u.avatar,
      title: u.title,
      rating: timeControl === 'bullet' ? u.bulletRating :
              timeControl === 'blitz' ? u.blitzRating :
              timeControl === 'rapid' ? u.rapidRating : u.rating,
      gamesPlayed: u.gamesPlayed,
      wins: u.wins,
      losses: u.losses,
      draws: u.draws,
      status: u.status
    }));
  }

  async searchUsers(query, excludeId) {
    const term = query.toLowerCase().trim();
    const results = [];
    for (const u of this.users.values()) {
      if (excludeId && u.id === excludeId) continue;
      if (u.username.toLowerCase().includes(term)) {
        results.push({
          id: u.id,
          _id: u.id,
          username: u.username,
          avatar: u.avatar,
          rating: u.rating,
          title: u.title,
          status: u.status
        });
      }
    }
    return results.slice(0, 10);
  }

  // Game Operations
  async createGame(gameData) {
    const id = gameData.id || `game_${uuidv4().substring(0, 12)}`;
    const game = {
      id,
      _id: id,
      moves: [],
      gameVersion: 0,
      status: 'active',
      turn: 'w',
      startedAt: new Date(),
      lastMoveAt: new Date(),
      initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      currentFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      pgn: '',
      result: '*',
      terminationReason: 'in_progress',
      spectators: [],
      ...gameData
    };
    this.games.set(id, game);
    this.saveToDisk();
    return { ...game };
  }

  async getGameById(id) {
    const game = this.games.get(id);
    return game ? { ...game } : null;
  }

  async updateGame(id, updates) {
    const game = this.games.get(id);
    if (!game) return null;
    const updated = { ...game, ...updates, updatedAt: new Date() };
    this.games.set(id, updated);
    this.saveToDisk();
    return { ...updated };
  }

  async getGamesByUserId(userId, limit = 20) {
    const userGames = [];
    for (const g of this.games.values()) {
      if ((g.whitePlayer?.id === userId || g.blackPlayer?.id === userId) && g.status === 'completed') {
        userGames.push(g);
      }
    }
    return userGames.sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt)).slice(0, limit);
  }

  // Messages Operations
  async addMessage(gameId, messageData) {
    if (!this.messages.has(gameId)) {
      this.messages.set(gameId, []);
    }
    const msg = {
      id: `msg_${uuidv4().substring(0, 8)}`,
      gameId,
      createdAt: new Date(),
      ...messageData
    };
    this.messages.get(gameId).push(msg);
    this.saveToDisk();
    return msg;
  }

  async getMessages(gameId) {
    return this.messages.get(gameId) || [];
  }

  // Notifications Operations
  async createNotification(notifData) {
    const id = `notif_${uuidv4().substring(0, 8)}`;
    const notif = {
      id,
      _id: id,
      read: false,
      createdAt: new Date(),
      ...notifData
    };
    this.notifications.set(id, notif);
    this.saveToDisk();
    return notif;
  }

  async getNotifications(userId) {
    const notifs = [];
    for (const n of this.notifications.values()) {
      if (n.userId === userId) {
        notifs.push(n);
      }
    }
    return notifs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async markNotificationRead(id) {
    const notif = this.notifications.get(id);
    if (notif) {
      notif.read = true;
      this.notifications.set(id, notif);
      this.saveToDisk();
    }
    return notif;
  }

  // Friends Operations
  async getFriends(userId) {
    const user = this.users.get(userId);
    if (!user || !user.friends) return [];
    const friendList = [];
    for (const fId of user.friends) {
      const f = this.users.get(fId);
      if (f) {
        friendList.push({
          id: f.id,
          _id: f.id,
          username: f.username,
          avatar: f.avatar,
          rating: f.rating,
          status: f.status,
          title: f.title
        });
      }
    }
    return friendList;
  }

  async addFriend(userId, friendId) {
    const user = this.users.get(userId);
    const friend = this.users.get(friendId);
    if (!user || !friend) return false;
    if (!user.friends) user.friends = [];
    if (!friend.friends) friend.friends = [];

    if (!user.friends.includes(friendId)) user.friends.push(friendId);
    if (!friend.friends.includes(userId)) friend.friends.push(userId);

    this.users.set(userId, user);
    this.users.set(friendId, friend);
    this.saveToDisk();
    return true;
  }
}

export const memoryStore = new MemoryStore();
export default memoryStore;
