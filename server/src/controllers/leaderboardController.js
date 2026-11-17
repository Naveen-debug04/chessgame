import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';

export async function getLeaderboard(req, res, next) {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const timeControl = req.query.timeControl || 'all';

    let leaderboard = null;
    if (isDbConnected()) {
      try {
        let sortField = 'rating';
        if (timeControl === 'bullet') sortField = 'bulletRating';
        if (timeControl === 'blitz') sortField = 'blitzRating';
        if (timeControl === 'rapid') sortField = 'rapidRating';

        const users = await User.find({})
          .sort({ [sortField]: -1 })
          .limit(limit)
          .select('username avatar title rating bulletRating blitzRating rapidRating gamesPlayed wins losses draws status');

        leaderboard = users.map((u, i) => ({
          rank: i + 1,
          id: u._id.toString(),
          username: u.username,
          avatar: u.avatar,
          title: u.title,
          rating: u[sortField],
          gamesPlayed: u.gamesPlayed,
          wins: u.wins,
          losses: u.losses,
          draws: u.draws,
          status: u.status
        }));
      } catch (err) {
        console.warn('[getLeaderboard] DB query warning:', err.message);
      }
    }

    if (!leaderboard || leaderboard.length === 0) {
      leaderboard = await memoryStore.getLeaderboard(limit, timeControl);
    }

    return res.status(200).json({ success: true, leaderboard });
  } catch (error) {
    next(error);
  }
}

export async function searchUsers(req, res, next) {
  try {
    const query = req.query.q || '';
    if (!query.trim()) {
      return res.status(200).json({ success: true, users: [] });
    }

    const currentUserId = req.user ? (req.user._id ? req.user._id.toString() : req.user.id) : null;

    let users = null;
    if (isDbConnected()) {
      try {
        const filter = {
          username: { $regex: query, $options: 'i' },
          ...(currentUserId && mongoose.Types.ObjectId.isValid(currentUserId) ? { _id: { $ne: currentUserId } } : {})
        };

        users = await User.find(filter)
          .limit(10)
          .select('username avatar title rating status');
      } catch (err) {
        console.warn('[searchUsers] DB query warning:', err.message);
      }
    }

    if (!users || users.length === 0) {
      users = await memoryStore.searchUsers(query, currentUserId);
    }

    return res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
}

export async function getUserProfile(req, res, next) {
  try {
    const { id } = req.params;

    let user = null;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      try {
        user = await User.findById(id).select('-passwordHash');
      } catch (err) {
        console.warn('[getUserProfile] DB query warning:', err.message);
      }
    }

    if (!user) {
      user = await memoryStore.findUserById(id);
      if (user) {
        user = { ...user };
        delete user.passwordHash;
      }
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
}
