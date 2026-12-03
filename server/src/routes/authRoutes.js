import express from 'express';
import { login, register, getMe, updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, updateProfile);
router.post('/logout', (_req, res) => {
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
});

export default router;