import express from 'express';
import { getUserProfile } from '../controllers/leaderboardController.js';
import { updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.patch('/me', authenticate, updateProfile);
router.get('/:id', getUserProfile);

export default router;
