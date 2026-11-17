import express from 'express';
import { getGame, getHistory, createPrivateRoom, createBotMatch, getAnalysis, getOnlinePlayers, createChallengeMatch } from '../controllers/gameController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/online-players', authenticate, getOnlinePlayers);
router.post('/challenge', authenticate, createChallengeMatch);
router.get('/history', authenticate, getHistory);
router.post('/rooms', authenticate, createPrivateRoom);
router.post('/bot', authenticate, createBotMatch);
router.get('/analysis/:id', getAnalysis);
router.get('/:id', getGame);

export default router;
