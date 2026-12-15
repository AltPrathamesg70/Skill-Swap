import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { presentMessage } from '../utils/present.js';
import { httpError } from '../utils/http.js';
import { idOf, pairKey } from '../utils/skills.js';

export async function openConversation(userId, otherId, exchangeId) {
  if (String(userId) === String(otherId)) throw httpError(400, 'Choose another student');
  const key = pairKey(userId, otherId);
  let convo = await Conversation.findOne({ pairKey: key });
  if (!convo) {
    convo = await Conversation.create({
      pairKey: key,
      participants: [userId, otherId],
      exchange: exchangeId || undefined,
      lastMessageAt: new Date(),
      lastBody: '',
    });
  } else if (exchangeId && !convo.exchange) {
    convo.exchange = exchangeId;
    await convo.save();
  }
  return convo;
}

export async function postMessage({ conversationId, senderId, body }) {
  const text = String(body || '').trim();
  if (!text) throw httpError(400, 'Message is empty');
  if (text.length > 2000) throw httpError(400, 'Message is too long');
  const convo = await Conversation.findById(conversationId);
  if (!convo || !convo.participants.some((participant) => String(participant) === String(senderId))) {
    throw httpError(403, 'You are not in this conversation');
  }
  const message = await Message.create({ conversation: convo._id, sender: senderId, body: text });
  convo.lastBody = text.slice(0, 140);
  convo.lastMessageAt = message.createdAt;
  await convo.save();
  const populated = await message.populate('sender', 'name avatarColor');
  return { convo, message: populated };
}

export function broadcastMessage(io, convo, message) {
  if (!io) return;
  const payload = presentMessage(message);
  io.to(`conv:${convo._id}`).emit('message:new', payload);
  const summary = {
    conversationId: String(convo._id),
    lastBody: convo.lastBody,
    lastMessageAt: convo.lastMessageAt,
    message: payload,
  };
  for (const participant of convo.participants) {
    io.to(`user:${idOf(participant)}`).emit('inbox:message', summary);
  }
}

export function broadcastExchange(io, exchange) {
  if (!io) return;
  const payload = { exchangeId: String(exchange._id), status: exchange.status };
  io.to(`user:${idOf(exchange.requester)}`).emit('exchange:updated', payload);
  io.to(`user:${idOf(exchange.recipient)}`).emit('exchange:updated', payload);
}
