import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    pairKey: { type: String, required: true, unique: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
    exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange' },
    lastBody: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const Conversation = mongoose.model('Conversation', conversationSchema);
