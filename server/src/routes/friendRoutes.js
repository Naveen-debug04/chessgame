import express from 'express';
import { getFriends, sendFriendRequest, respondFriendRequest } from '../controllers/friendController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, getFriends);
router.post('/requests', authenticate, sendFriendRequest);
router.patch('/requests/respond', authenticate, respondFriendRequest);

export default router;
