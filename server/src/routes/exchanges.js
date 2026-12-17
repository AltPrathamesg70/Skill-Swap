import { Router } from 'express';
import { Exchange } from '../models/Exchange.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import {
  assertDuration,
  assertScheduleTime,
  completeExchange,
  createReview,
  findOwnedExchange,
} from '../services/exchangeFlow.js';
import { broadcastExchange, openConversation } from '../services/chat.js';
import { asyncRoute, httpError } from '../utils/http.js';
import { presentExchange, presentReview } from '../utils/present.js';
import { canonicalSkillName, idOf, meetingLinkFor, safeHttpUrl } from '../utils/skills.js';

const router = Router();
router.use(requireAuth);

const POPULATE = 'name college program year bio avatarColor canTeach wantToLearn availability badges ratingAvg ratingCount taughtCount learnedCount sessionCount role status';

async function loadExchange(id) {
  const exchange = await Exchange.findById(id).populate('requester', POPULATE).populate('recipient', POPULATE);
  if (!exchange) throw httpError(404, 'Exchange not found');
  return exchange;
}

function applySchedule(exchange, body) {
  if (!body.scheduledAt) throw httpError(400, 'Pick a date and time');
  exchange.scheduledAt = assertScheduleTime(body.scheduledAt);
  exchange.durationMin = assertDuration(body.durationMin);
  exchange.meetingLink = body.meetingLink ? safeHttpUrl(body.meetingLink) : meetingLinkFor(exchange._id);
  exchange.status = 'scheduled';
}

router.get('/summary', asyncRoute(async (req, res) => {
  const incomingPending = await Exchange.countDocuments({ recipient: req.user._id, status: 'pending' });
  res.json({ incomingPending });
}));

router.get('/', asyncRoute(async (req, res) => {
  const exchanges = await Exchange.find({
    $or: [{ requester: req.user._id }, { recipient: req.user._id }],
  })
    .sort({ createdAt: -1 })
    .populate('requester', POPULATE)
    .populate('recipient', POPULATE);
  const incomingPending = exchanges.filter(
    (item) => item.status === 'pending' && idOf(item.recipient) === String(req.user._id),
  ).length;
  res.json({ exchanges: exchanges.map(presentExchange), incomingPending });
}));

router.post('/', asyncRoute(async (req, res) => {
  if (req.user.role !== 'student') throw httpError(403, 'Admin accounts do not join swaps');
  const recipient = await User.findById(req.body.recipientId);
  if (!recipient || recipient.role !== 'student' || recipient.status !== 'active') {
    throw httpError(404, 'Student not found');
  }
  if (String(recipient._id) === String(req.user._id)) throw httpError(400, 'Choose another student');

  const offerSkill = req.body.offerSkill
    ? canonicalSkillName(req.user.canTeach, req.body.offerSkill)
    : '';
  const requestSkill = req.body.requestSkill
    ? canonicalSkillName(recipient.canTeach, req.body.requestSkill)
    : '';
  if (req.body.offerSkill && !offerSkill) throw httpError(400, 'Offer a skill from your Can Teach list');
  if (req.body.requestSkill && !requestSkill) throw httpError(400, 'That student does not teach this skill');
  if (!offerSkill && !requestSkill) throw httpError(400, 'Offer a skill, request a skill, or both');

  const duplicate = await Exchange.findOne({
    requester: req.user._id,
    recipient: recipient._id,
    offerSkill,
    requestSkill,
    status: { $in: ['pending', 'accepted', 'scheduled'] },
  });
  if (duplicate) throw httpError(409, 'You already have an open swap with these skills');

  const rawProposedTimes = Array.isArray(req.body.proposedTimes) ? req.body.proposedTimes : [];
  if (rawProposedTimes.length > 3) throw httpError(400, 'Suggest up to three times');
  const proposedTimes = rawProposedTimes.map((value) => assertScheduleTime(value));

  const exchange = await Exchange.create({
    requester: req.user._id,
    recipient: recipient._id,
    offerSkill,
    requestSkill,
    note: String(req.body.note || '').trim().slice(0, 500),
    proposedTimes,
  });
  const populated = await loadExchange(exchange._id);
  broadcastExchange(req.app.get('io'), populated);
  res.status(201).json({ exchange: presentExchange(populated) });
}));

router.get('/:id', asyncRoute(async (req, res) => {
  const exchange = await findOwnedExchange(req.params.id, req.user._id);
  const reviews = await Review.find({ exchange: exchange._id }).populate('reviewer', 'name avatarColor');
  res.json({ exchange: presentExchange(exchange), reviews: reviews.map(presentReview) });
}));

router.post('/:id/accept', asyncRoute(async (req, res) => {
  const exchange = await findOwnedExchange(req.params.id, req.user._id);
  if (idOf(exchange.recipient) !== String(req.user._id)) throw httpError(403, 'Only the recipient can accept');
  if (exchange.status !== 'pending') throw httpError(400, 'This request is no longer pending');
  if (req.body.scheduledAt) applySchedule(exchange, req.body);
  else exchange.status = 'accepted';
  await exchange.save();
  await openConversation(exchange.requester._id, exchange.recipient._id, exchange._id);
  broadcastExchange(req.app.get('io'), exchange);
  res.json({ exchange: presentExchange(exchange) });
}));

router.post('/:id/decline', asyncRoute(async (req, res) => {
  const exchange = await findOwnedExchange(req.params.id, req.user._id);
  if (idOf(exchange.recipient) !== String(req.user._id)) throw httpError(403, 'Only the recipient can decline');
  if (exchange.status !== 'pending') throw httpError(400, 'This request is no longer pending');
  exchange.status = 'declined';
  await exchange.save();
  broadcastExchange(req.app.get('io'), exchange);
  res.json({ exchange: presentExchange(exchange) });
}));

router.post('/:id/schedule', asyncRoute(async (req, res) => {
  const exchange = await findOwnedExchange(req.params.id, req.user._id);
  if (!['accepted', 'scheduled'].includes(exchange.status)) {
    throw httpError(400, 'Accept the swap before scheduling it');
  }
  applySchedule(exchange, req.body);
  await exchange.save();
  await openConversation(exchange.requester._id, exchange.recipient._id, exchange._id);
  broadcastExchange(req.app.get('io'), exchange);
  res.json({ exchange: presentExchange(exchange) });
}));

router.post('/:id/complete', asyncRoute(async (req, res) => {
  const exchange = await findOwnedExchange(req.params.id, req.user._id);
  await completeExchange(exchange);
  const fresh = await loadExchange(exchange._id);
  broadcastExchange(req.app.get('io'), fresh);
  res.json({ exchange: presentExchange(fresh) });
}));

router.post('/:id/cancel', asyncRoute(async (req, res) => {
  const exchange = await findOwnedExchange(req.params.id, req.user._id);
  const mine = String(req.user._id);
  if (exchange.status === 'pending' && idOf(exchange.requester) !== mine) {
    throw httpError(403, 'Only the requester can withdraw a pending swap');
  }
  if (!['pending', 'accepted', 'scheduled'].includes(exchange.status)) {
    throw httpError(400, 'This swap can no longer be cancelled');
  }
  exchange.status = 'cancelled';
  exchange.cancelledBy = req.user._id;
  await exchange.save();
  broadcastExchange(req.app.get('io'), exchange);
  res.json({ exchange: presentExchange(exchange) });
}));

router.post('/:id/reviews', asyncRoute(async (req, res) => {
  const exchange = await findOwnedExchange(req.params.id, req.user._id);
  try {
    const review = await createReview({
      exchange,
      reviewerId: req.user._id,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    const populated = await review.populate('reviewer', 'name avatarColor');
    res.status(201).json({ review: presentReview(populated) });
  } catch (error) {
    if (error.code === 11000) throw httpError(409, 'You already reviewed this session');
    throw error;
  }
}));

export default router;
