import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Friendship } from '../models/Friendship.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';

export async function getFriends(req, res, next) {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    let friends = [];
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      try {
        const user = await User.findById(userId).populate('friends', 'username avatar title rating status');
        friends = user?.friends || [];
      } catch (err) {
        console.warn('[getFriends] DB lookup warning:', err.message);
      }
    }

    if (!friends || friends.length === 0) {
      friends = await memoryStore.getFriends(userId);
    }

    return res.status(200).json({ success: true, count: friends.length, friends });
  } catch (error) {
    next(error);
  }
}

export async function sendFriendRequest(req, res, next) {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;
    const { targetUserId } = req.body;

    if (!targetUserId) {
      return res.status(400).json({ success: false, message: 'Target user ID is required.' });
    }

    if (userId === targetUserId) {
      return res.status(400).json({ success: false, message: 'Cannot add yourself as a friend.' });
    }

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(userId) && mongoose.Types.ObjectId.isValid(targetUserId)) {
      try {
        const existing = await Friendship.findOne({
          $or: [
            { requester: userId, recipient: targetUserId },
            { requester: targetUserId, recipient: userId }
          ]
        });

        if (existing) {
          return res.status(400).json({ success: false, message: `Friend request status is currently: ${existing.status}` });
        }

        await Friendship.create({ requester: userId, recipient: targetUserId, status: 'pending' });
      } catch (err) {
        console.warn('[sendFriendRequest] DB warning, saving to memoryStore:', err.message);
        await memoryStore.addFriend(userId, targetUserId);
      }
    } else {
      // In-memory instant add for demo fluidity
      await memoryStore.addFriend(userId, targetUserId);
    }

    return res.status(200).json({ success: true, message: 'Friend request sent.' });
  } catch (error) {
    next(error);
  }
}

export async function respondFriendRequest(req, res, next) {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;
    const { requestId, action } = req.body; // action: 'accept' or 'decline'

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(requestId)) {
      try {
        const friendship = await Friendship.findById(requestId);
        if (friendship && friendship.recipient.toString() === userId) {
          if (action === 'accept') {
            friendship.status = 'accepted';
            await friendship.save();
            await User.findByIdAndUpdate(friendship.requester, { $addToSet: { friends: friendship.recipient } });
            await User.findByIdAndUpdate(friendship.recipient, { $addToSet: { friends: friendship.requester } });
          } else {
            friendship.status = 'declined';
            await friendship.save();
          }
        }
      } catch (err) {
        console.warn('[respondFriendRequest] DB warning:', err.message);
      }
    }

    return res.status(200).json({ success: true, message: `Request ${action}ed.` });
  } catch (error) {
    next(error);
  }
}
