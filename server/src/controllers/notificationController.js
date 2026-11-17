import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';

export async function getNotifications(req, res, next) {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    let notifications = [];
    if (isDbConnected()) {
      try {
        notifications = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(30);
      } catch (err) {
        console.warn('[getNotifications] DB warning:', err.message);
      }
    }

    if (!notifications || notifications.length === 0) {
      notifications = await memoryStore.getNotifications(userId);
    }

    return res.status(200).json({ success: true, count: notifications.length, notifications });
  } catch (error) {
    next(error);
  }
}

export async function markAsRead(req, res, next) {
  try {
    const { id } = req.params;

    let notif = null;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      try {
        notif = await Notification.findByIdAndUpdate(id, { read: true }, { new: true });
      } catch (err) {
        console.warn('[markAsRead] DB warning:', err.message);
      }
    }

    if (!notif) {
      notif = await memoryStore.markNotificationRead(id);
    }

    return res.status(200).json({ success: true, notification: notif });
  } catch (error) {
    next(error);
  }
}

export async function markAllAsRead(req, res, next) {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;

    if (isDbConnected()) {
      try {
        await Notification.updateMany({ userId, read: false }, { read: true });
      } catch (err) {
        console.warn('[markAllAsRead] DB warning:', err.message);
      }
    }

    for (const n of memoryStore.notifications.values()) {
      if (n.userId === userId) n.read = true;
    }

    return res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    next(error);
  }
}
