import { Router } from 'express';
import { User } from '../models/User.js';
import { Review } from '../models/Review.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncRoute, httpError } from '../utils/http.js';
import { presentReview, presentUser } from '../utils/present.js';
import { cleanAvailability, cleanSkills } from '../utils/skills.js';

const router = Router();
router.use(requireAuth);

router.patch('/me', asyncRoute(async (req, res) => {
  const user = req.user;
  if (req.body.name !== undefined) {
    const name = String(req.body.name || '').trim();
    if (name.length < 2) throw httpError(400, 'Name is required');
    user.name = name.slice(0, 80);
  }
  if (req.body.college !== undefined) user.college = String(req.body.college || '').trim().slice(0, 80);
  if (req.body.program !== undefined) user.program = String(req.body.program || '').trim().slice(0, 80);
  if (req.body.year !== undefined) {
    if (req.body.year === '' || req.body.year === null) user.year = undefined;
    else {
      const year = Number(req.body.year);
      if (!Number.isInteger(year) || year < 1 || year > 6) throw httpError(400, 'Year must be between 1 and 6');
      user.year = year;
    }
  }
  if (req.body.bio !== undefined) user.bio = String(req.body.bio || '').trim().slice(0, 500);
  if (req.body.canTeach !== undefined) user.canTeach = cleanSkills(req.body.canTeach, { blurb: true });
  if (req.body.wantToLearn !== undefined) user.wantToLearn = cleanSkills(req.body.wantToLearn);
  if (req.body.availability !== undefined) user.availability = cleanAvailability(req.body.availability);
  await user.save();
  res.json({ user: presentUser(user, 'self') });
}));

router.get('/:id/reviews', asyncRoute(async (req, res) => {
  const reviews = await Review.find({ reviewee: req.params.id })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('reviewer', 'name avatarColor');
  res.json({ reviews: reviews.map(presentReview) });
}));

router.get('/:id', asyncRoute(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.json({ user: presentUser(req.user, 'self') });
  }
  const user = await User.findById(req.params.id);
  if (!user || user.status !== 'active' || user.role !== 'student') throw httpError(404, 'Student not found');
  res.json({ user: presentUser(user) });
}));

export default router;
