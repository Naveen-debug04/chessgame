import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  phone: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  email: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    lowercase: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  avatar: {
    type: String,
    default: 'avatar-1'
  },
  title: {
    type: String,
    default: 'Grandmaster in Training'
  },
  bio: {
    type: String,
    default: 'Ready to write history on the 64 squares.'
  },
  rating: {
    type: Number,
    default: 1200
  },
  bulletRating: {
    type: Number,
    default: 1200
  },
  blitzRating: {
    type: Number,
    default: 1200
  },
  rapidRating: {
    type: Number,
    default: 1200
  },
  gamesPlayed: {
    type: Number,
    default: 0
  },
  wins: {
    type: Number,
    default: 0
  },
  losses: {
    type: Number,
    default: 0
  },
  draws: {
    type: Number,
    default: 0
  },
  friends: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  status: {
    type: String,
    enum: ['online', 'offline', 'in-game'],
    default: 'offline'
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  preferences: {
    boardTheme: { type: String, default: 'emerald' },
    pieceTheme: { type: String, default: 'standard' },
    soundEnabled: { type: Boolean, default: true },
    theme: { type: String, default: 'dark' }
  }
}, {
  timestamps: true
});

userSchema.index({ rating: -1 });

export const User = mongoose.model('User', userSchema);
export default User;
