import express from 'express';
import { getLeaderboard, searchUsers } from '../controllers/leaderboardController.js';

const router = express.Router();

router.get('/', getLeaderboard);
router.get('/search', searchUsers);

export default router;
