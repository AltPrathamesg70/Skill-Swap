import { Conversation } from './models/Conversation.js';
import { User } from './models/User.js';
import { verifySocketToken } from './middleware/auth.js';
import { broadcastMessage, postMessage } from './services/chat.js';

export function attachSocket(io) {
  io.use(async (socket, next) => {
    try {
      const userId = verifySocketToken(socket.handshake.auth?.token || '');
      const user = await User.findById(userId).select('status name');
      if (!user || user.status === 'suspended') return next(new Error('unauthorized'));
      socket.userId = String(user._id);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('conv:join', async (conversationId) => {
      const convo = await Conversation.findById(conversationId);
      if (!convo || !convo.participants.some((participant) => String(participant) === socket.userId)) return;
      socket.join(`conv:${conversationId}`);
    });

    socket.on('message:send', async (payload, ack) => {
      try {
        const { convo, message } = await postMessage({
          conversationId: payload?.conversationId,
          senderId: socket.userId,
          body: payload?.body,
        });
        broadcastMessage(io, convo, message);
        ack?.({ ok: true, messageId: String(message._id) });
      } catch (error) {
        ack?.({ ok: false, error: error.status ? error.message : 'Could not send message' });
      }
    });
  });
}
