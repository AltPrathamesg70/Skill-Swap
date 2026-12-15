import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange', required: true, index: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', maxlength: 500 },
    skill: { type: String, default: '' },
  },
  { timestamps: true },
);

reviewSchema.index({ exchange: 1, reviewer: 1 }, { unique: true });

export const Review = mongoose.model('Review', reviewSchema);
