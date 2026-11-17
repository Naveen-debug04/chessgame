import mongoose from 'mongoose';

const gameSchema = new mongoose.Schema({
  id: {
    type: String,
    sparse: true,
    index: true
  },
  whitePlayer: {
    id: { type: String, required: true },
    username: { type: String, required: true },
    rating: { type: Number, default: 1200 },
    avatar: { type: String, default: 'avatar-1' },
    isBot: { type: Boolean, default: false }
  },
  blackPlayer: {
    id: { type: String },
    username: { type: String },
    rating: { type: Number, default: 1200 },
    avatar: { type: String, default: 'avatar-2' },
    isBot: { type: Boolean, default: false }
  },
  status: {
    type: String,
    enum: ['waiting', 'active', 'completed', 'aborted'],
    default: 'waiting'
  },
  timeControl: {
    name: { type: String, default: 'Rapid 10+0' },
    type: { type: String, enum: ['bullet', 'blitz', 'rapid', 'untimed'], default: 'rapid' },
    initialSeconds: { type: Number, default: 600 },
    incrementSeconds: { type: Number, default: 0 }
  },
  initialFen: {
    type: String,
    default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  },
  currentFen: {
    type: String,
    default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  },
  moves: [{
    from: String,
    to: String,
    promotion: String,
    san: String,
    piece: String,
    color: String,
    fen: String,
    timestamp: { type: Date, default: Date.now },
    whiteTimeLeft: Number,
    blackTimeLeft: Number
  }],
  pgn: {
    type: String,
    default: ''
  },
  result: {
    type: String,
    enum: ['white', 'black', 'draw', '*'],
    default: '*'
  },
  terminationReason: {
    type: String,
    enum: [
      'checkmate',
      'resignation',
      'timeout',
      'stalemate',
      'threefold_repetition',
      'fifty_move_rule',
      'insufficient_material',
      'draw_agreement',
      'abandoned',
      'in_progress'
    ],
    default: 'in_progress'
  },
  ratingChanges: {
    white: { old: Number, new: Number, diff: Number },
    black: { old: Number, new: Number, diff: Number }
  },
  whiteTimeLeft: {
    type: Number,
    default: 600000 // 10 minutes in ms
  },
  blackTimeLeft: {
    type: Number,
    default: 600000
  },
  turn: {
    type: String,
    enum: ['w', 'b'],
    default: 'w'
  },
  gameVersion: {
    type: Number,
    default: 0
  },
  roomCode: {
    type: String
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  drawOfferedBy: {
    type: String,
    default: null
  },
  spectators: [{
    id: String,
    username: String
  }],
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  lastMoveAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

gameSchema.index({ 'whitePlayer.id': 1 });
gameSchema.index({ 'blackPlayer.id': 1 });
gameSchema.index({ status: 1 });
gameSchema.index({ createdAt: -1 });
gameSchema.index({ roomCode: 1 }, { sparse: true });

export const Game = mongoose.model('Game', gameSchema);
export default Game;
