import { Exchange } from '../models/Exchange.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { recomputeBadges, rememberSkill } from './badges.js';
import { httpError } from '../utils/http.js';
import { idOf } from '../utils/skills.js';

const DURATIONS = new Set([30, 45, 60, 90, 120]);

export function assertDuration(value) {
  const duration = Number(value || 60);
  if (!DURATIONS.has(duration)) throw httpError(400, 'Duration must be 30, 45, 60, 90, or 120 minutes');
  return duration;
}

export function assertScheduleTime(value) {
  const when = new Date(value);
  if (Number.isNaN(when.getTime())) throw httpError(400, 'Pick a valid date and time');
  const earliest = Date.now() - 24 * 60 * 60 * 1000;
  const latest = Date.now() + 180 * 24 * 60 * 60 * 1000;
  if (when.getTime() < earliest || when.getTime() > latest) {
    throw httpError(400, 'Schedule the session within the next six months');
  }
  return when;
}

function participantIds(exchange) {
  return [idOf(exchange.requester), idOf(exchange.recipient)];
}

export function assertParticipant(exchange, userId) {
  if (!participantIds(exchange).includes(String(userId))) {
    throw httpError(403, 'You are not part of this exchange');
  }
}

async function creditSkill(user, name, direction) {
  if (!name) return;
  if (direction === 'taught') {
    user.taughtCount += 1;
    user.taughtSkills = rememberSkill(user.taughtSkills, name);
  } else {
    user.learnedCount += 1;
    user.learnedSkills = rememberSkill(user.learnedSkills, name);
  }
}

export async function completeExchange(exchange) {
  if (exchange.status === 'completed') return exchange;
  if (!['scheduled', 'accepted'].includes(exchange.status)) {
    throw httpError(400, 'Accept the swap before marking it complete');
  }
  exchange.status = 'completed';
  exchange.completedAt = new Date();
  await exchange.save();

  const requester = await User.findById(idOf(exchange.requester));
  const recipient = await User.findById(idOf(exchange.recipient));
  requester.sessionCount += 1;
  recipient.sessionCount += 1;
  await creditSkill(requester, exchange.offerSkill, 'taught');
  await creditSkill(recipient, exchange.offerSkill, 'learned');
  await creditSkill(requester, exchange.requestSkill, 'learned');
  await creditSkill(recipient, exchange.requestSkill, 'taught');
  await requester.save();
  await recipient.save();
  await recomputeBadges(requester._id);
  await recomputeBadges(recipient._id);
  return exchange;
}

export async function createReview({ exchange, reviewerId, rating, comment }) {
  if (exchange.status !== 'completed') throw httpError(400, 'Reviews open after the session is complete');
  const ratingNum = Number(rating);
  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    throw httpError(400, 'Rating must be a whole number from 1 to 5');
  }
  assertParticipant(exchange, reviewerId);
  const requesterId = idOf(exchange.requester);
  const recipientId = idOf(exchange.recipient);
  const revieweeId = String(reviewerId) === requesterId ? recipientId : requesterId;
  const skill = String(reviewerId) === requesterId ? exchange.requestSkill : exchange.offerSkill;

  const review = await Review.create({
    exchange: exchange._id,
    reviewer: reviewerId,
    reviewee: revieweeId,
    rating: ratingNum,
    comment: String(comment || '').trim().slice(0, 500),
    skill: skill || exchange.offerSkill || exchange.requestSkill || '',
  });

  const stats = await Review.aggregate([
    { $match: { reviewee: review.reviewee } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const reviewee = await User.findById(revieweeId);
  reviewee.ratingAvg = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
  reviewee.ratingCount = stats[0]?.count || 0;
  await reviewee.save();
  await recomputeBadges(reviewee._id);
  return review;
}

export async function findOwnedExchange(id, userId) {
  const exchange = await Exchange.findById(id).populate('requester').populate('recipient');
  if (!exchange) throw httpError(404, 'Exchange not found');
  assertParticipant(exchange, userId);
  return exchange;
}
