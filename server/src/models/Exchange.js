import mongoose from 'mongoose';

const exchangeSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    offerSkill: { type: String, default: '' },
    requestSkill: { type: String, default: '' },
    note: { type: String, default: '', maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'scheduled', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    proposedTimes: { type: [Date], default: [] },
    scheduledAt: Date,
    durationMin: { type: Number, default: 60 },
    meetingLink: { type: String, default: '' },
    completedAt: Date,
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const Exchange = mongoose.model('Exchange', exchangeSchema);
