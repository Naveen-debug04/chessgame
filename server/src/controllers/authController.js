import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { signToken } from '../config/jwt.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';

export async function register(req, res, next) {
  try {
    const { username, phone, phoneno, password, avatar } = req.body;
    const rawPhone = (phone || phoneno || '').trim();

    if (!username || !rawPhone || !password) {
      return res.status(400).json({ success: false, message: 'Username, phone number, and password are required.' });
    }

    const trimmedUsername = username.trim();

    if (trimmedUsername.length < 3 || trimmedUsername.length > 20) {
      return res.status(400).json({ success: false, message: 'Username must be between 3 and 20 characters.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const digitsOnly = rawPhone.replace(/\D/g, '');
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      return res.status(400).json({ success: false, message: 'Please provide a valid phone number (7-15 digits).' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    let userObj = null;
    let userId = null;

    if (isDbConnected()) {
      const existingUser = await User.findOne({
        $or: [
          { phone: rawPhone },
          { username: new RegExp(`^${trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        ]
      });

      if (existingUser) {
        return res.status(409).json({ success: false, message: 'Username or phone number is already registered.' });
      }

      const dbUser = await User.create({
        username: trimmedUsername,
        phone: rawPhone,
        passwordHash,
        avatar: avatar || 'avatar-1'
      });

      userObj = dbUser.toObject();
      userId = dbUser._id.toString();
      userObj.id = userId;

      // Keep memoryStore synchronized
      await memoryStore.createUser({
        ...userObj,
        id: userId,
        _id: userId,
        passwordHash
      });
    } else {
      const existingUser = (await memoryStore.findUserByPhone(rawPhone)) || (await memoryStore.findUserByUsername(trimmedUsername));
      if (existingUser) {
        return res.status(409).json({ success: false, message: 'Username or phone number is already registered.' });
      }

      const memUser = await memoryStore.createUser({
        username: trimmedUsername,
        phone: rawPhone,
        passwordHash,
        avatar: avatar || 'avatar-1'
      });
      userObj = { ...memUser };
      userId = memUser.id || memUser._id;
    }

    const token = signToken({
      id: userId,
      username: userObj.username,
      phone: userObj.phone,
      rating: userObj.rating || 1200,
      avatar: userObj.avatar || 'avatar-1'
    });
    delete userObj.passwordHash;

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Welcome to CHESSVERSE.',
      token,
      user: userObj
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Username or phone number is already registered.' });
    }
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = req.body; // username or phone number (or email)

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Username/phone and password are required.' });
    }

    const cleanIdentifier = identifier.trim();

    let user = null;
    if (isDbConnected()) {
      try {
        user = await User.findOne({
          $or: [
            { phone: cleanIdentifier },
            { email: cleanIdentifier.toLowerCase() },
            { username: new RegExp(`^${cleanIdentifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
          ]
        });
      } catch (dbErr) {
        console.warn('[Login] DB findOne warning:', dbErr.message);
      }
    }

    // Fall back to memory store if not found in MongoDB
    if (!user) {
      user = (await memoryStore.findUserByPhone(cleanIdentifier)) ||
             (await memoryStore.findUserByUsername(cleanIdentifier)) ||
             (await memoryStore.findUserByEmail(cleanIdentifier));
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Incorrect password.' });
    }

    const userId = user._id ? user._id.toString() : user.id;
    const token = signToken({
      id: userId,
      username: user.username,
      phone: user.phone,
      rating: user.rating || 1200,
      avatar: user.avatar || 'avatar-1'
    });

    const userObj = user.toObject ? user.toObject() : { ...user };
    delete userObj.passwordHash;
    userObj.id = userId;

    // Update status to online in background
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      try {
        await User.findByIdAndUpdate(userId, { status: 'online', lastActive: new Date() });
      } catch {}
    }
    await memoryStore.updateUser(userId, { status: 'online', lastActive: new Date() });

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: userObj
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = req.user.toObject ? req.user.toObject() : { ...req.user };
    delete user.passwordHash;
    if (!user.id && user._id) {
      user.id = user._id.toString();
    }
    return res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const userId = req.user._id ? req.user._id.toString() : req.user.id;
    const { avatar, bio, title, preferences } = req.body;

    const updates = {};
    if (avatar) updates.avatar = avatar;
    if (bio !== undefined) updates.bio = bio;
    if (title) updates.title = title;
    if (preferences) updates.preferences = { ...req.user.preferences, ...preferences };

    let updatedUser = null;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      try {
        updatedUser = await User.findByIdAndUpdate(userId, updates, { new: true }).select('-passwordHash');
      } catch (err) {
        console.warn('[updateProfile] DB update error:', err.message);
      }
    }

    const memUpdated = await memoryStore.updateUser(userId, updates);
    if (!updatedUser && memUpdated) {
      updatedUser = { ...memUpdated };
      delete updatedUser.passwordHash;
    }

    return res.status(200).json({ success: true, message: 'Profile updated.', user: updatedUser });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user) {
      const userId = req.user._id ? req.user._id.toString() : req.user.id;
      if (isDbConnected() && mongoose.Types.ObjectId.isValid(userId)) {
        try {
          await User.findByIdAndUpdate(userId, { status: 'offline', lastActive: new Date() });
        } catch {}
      }
      await memoryStore.updateUser(userId, { status: 'offline', lastActive: new Date() });
    }
    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
}
