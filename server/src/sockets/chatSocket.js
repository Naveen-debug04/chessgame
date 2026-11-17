import { Message } from '../models/Message.js';
import { isDbConnected } from '../config/db.js';
import { memoryStore } from '../models/memoryStore.js';

export function registerChatHandlers(io, socket) {
  // Send in-game message
  socket.on('chat:send', async (data) => {
    try {
      const { gameId, content } = data;
      if (!gameId || !content || !content.trim()) return;

      const trimmedContent = content.trim().substring(0, 300);
      const user = socket.data.user || {
        id: `guest_${socket.id.substring(0, 4)}`,
        username: 'Spectator',
        avatar: 'avatar-1'
      };

      const msgData = {
        gameId,
        senderId: user.id || user._id,
        senderName: user.username,
        senderAvatar: user.avatar || 'avatar-1',
        content: trimmedContent,
        createdAt: new Date()
      };

      if (isDbConnected()) {
        await Message.create(msgData);
      } else {
        await memoryStore.addMessage(gameId, msgData);
      }

      // Broadcast to all participants in this game room
      io.to(gameId).emit('chat:message', msgData);
    } catch (err) {
      console.error('[Chat Socket Error]', err);
    }
  });

  // Fetch chat history for room
  socket.on('chat:history', async ({ gameId }) => {
    try {
      if (!gameId) return;
      let messages;
      if (isDbConnected()) {
        messages = await Message.find({ gameId }).sort({ createdAt: 1 }).limit(100);
      } else {
        messages = await memoryStore.getMessages(gameId);
      }
      socket.emit('chat:history', { gameId, messages });
    } catch (err) {
      console.error('[Chat History Error]', err);
    }
  });
}
