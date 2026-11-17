import mongoose from 'mongoose';
import { verifyToken } from '../config/jwt.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded || !decoded.id) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }

    let user = null;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(decoded.id)) {
      try {
        user = await User.findById(decoded.id).select('-passwordHash');
      } catch (dbErr) {
        console.warn('[Auth Middleware] DB lookup warning:', dbErr.message);
      }
    }

    if (!user) {
      user = await memoryStore.findUserById(decoded.id);
      if (user) {
        user = { ...user };
        delete user.passwordHash;
      }
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'User account not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('[Auth Middleware] Internal error:', error);
    return res.status(500).json({ success: false, message: 'Internal authentication error.' });
  }
}

export function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');

  if (!token) {
    // Allow guest / spectator connections if token is not passed, but mark as spectator
    socket.data.isGuest = true;
    socket.data.user = {
      id: `guest_${socket.id.substring(0, 5)}`,
      username: `Spectator_${socket.id.substring(0, 4)}`,
      avatar: 'avatar-1',
      rating: 1200
    };
    return next();
  }

  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) {
    socket.data.isGuest = true;
    socket.data.user = {
      id: `guest_${socket.id.substring(0, 5)}`,
      username: `Spectator_${socket.id.substring(0, 4)}`,
      avatar: 'avatar-1',
      rating: 1200
    };
    return next();
  }

  socket.data.isGuest = false;
  socket.data.userId = decoded.id;
  socket.data.username = decoded.username;
  socket.data.user = {
    id: decoded.id,
    _id: decoded.id,
    username: decoded.username,
    phone: decoded.phone,
    rating: Number(decoded.rating) || 1200,
    avatar: decoded.avatar || 'avatar-1'
  };
  next();
}
