import { Router } from 'express';
import { Exchange } from '../models/Exchange.js';
import { Review } from '../models/Review.js';
import { requireAuth } from '../middleware/auth.js';
import { badgeSnapshot } from '../services/badges.js';
import { asyncRoute } from '../utils/http.js';
import { presentExchange, presentReview, presentUser } from '../utils/present.js';

const router = Router();
router.use(requireAuth);

const POPULATE = 'name college program avatarColor ratingAvg ratingCount role';

router.get('/', asyncRoute(async (req, res) => {
  const mine = { $or: [{ requester: req.user._id }, { recipient: req.user._id }] };
  const [completed, upcoming, reviews] = await Promise.all([
    Exchange.find({ ...mine, status: 'completed' }).sort({ completedAt: -1 }).populate('requester', POPULATE).populate('recipient', POPULATE),
    Exchange.find({ ...mine, status: 'scheduled' }).sort({ scheduledAt: 1 }).populate('requester', POPULATE).populate('recipient', POPULATE),
    Review.find({ reviewee: req.user._id }).sort({ createdAt: -1 }).limit(10).populate('reviewer', 'name avatarColor'),
  ]);
  const minutes = completed.reduce((sum, item) => sum + (item.durationMin || 60), 0);
  res.json({
    user: presentUser(req.user, 'self'),
    badges: badgeSnapshot(req.user),
    stats: {
      taughtCount: req.user.taughtCount || 0,
      learnedCount: req.user.learnedCount || 0,
      sessionCount: req.user.sessionCount || 0,
      hours: Math.round((minutes / 60) * 10) / 10,
      ratingAvg: req.user.ratingAvg || 0,
      ratingCount: req.user.ratingCount || 0,
    },
    history: completed.map(presentExchange),
    upcoming: upcoming.map(presentExchange),
    reviews: reviews.map(presentReview),
  });
}));

export default router;
