import { Router } from 'express';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { broadcastMessage, openConversation, postMessage } from '../services/chat.js';
import { asyncRoute, httpError } from '../utils/http.js';
import { presentMessage, presentUser } from '../utils/present.js';

const router = Router();
router.use(requireAuth);

function presentConversation(convo) {
  return {
    id: convo._id,
    participants: (convo.participants || []).map((person) => presentUser(person)),
    exchangeId: convo.exchange || null,
    lastBody: convo.lastBody || '',
    lastMessageAt: convo.lastMessageAt,
  };
}

router.get('/', asyncRoute(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .sort({ lastMessageAt: -1 })
    .populate('participants', 'name college program avatarColor role status');
  res.json({ conversations: conversations.map(presentConversation) });
}));

router.post('/', asyncRoute(async (req, res) => {
  const other = await User.findById(req.body.userId);
  if (!other || other.status !== 'active') throw httpError(404, 'Student not found');
  const convo = await openConversation(req.user._id, other._id);
  const populated = await convo.populate('participants', 'name college program avatarColor role status');
  res.status(201).json({ conversation: presentConversation(populated) });
}));

router.get('/:id/messages', asyncRoute(async (req, res) => {
  const convo = await Conversation.findById(req.params.id);
  if (!convo || !convo.participants.some((participant) => String(participant) === String(req.user._id))) {
    throw httpError(404, 'Conversation not found');
  }
  const messages = await Message.find({ conversation: convo._id })
    .sort({ createdAt: 1 })
    .limit(300)
    .populate('sender', 'name avatarColor');
  res.json({ messages: messages.map(presentMessage) });
}));

router.post('/:id/messages', asyncRoute(async (req, res) => {
  const { convo, message } = await postMessage({
    conversationId: req.params.id,
    senderId: req.user._id,
    body: req.body.body,
  });
  broadcastMessage(req.app.get('io'), convo, message);
  res.status(201).json({ message: presentMessage(message) });
}));

export default router;
