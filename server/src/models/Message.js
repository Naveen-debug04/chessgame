import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  gameId: {
    type: String,
    required: true,
    index: true
  },
  senderId: {
    type: String,
    required: true
  },
  senderName: {
    type: String,
    required: true
  },
  senderAvatar: {
    type: String,
    default: 'avatar-1'
  },
  content: {
    type: String,
    required: true,
    maxlength: 300
  },
  isSystem: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

messageSchema.index({ gameId: 1, createdAt: 1 });

export const Message = mongoose.model('Message', messageSchema);
export default Message;
