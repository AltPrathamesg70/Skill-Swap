import { Router } from 'express';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncRoute } from '../utils/http.js';
import { presentUser } from '../utils/present.js';
import { rankMatches } from '../services/match.js';

const router = Router();
router.use(requireAuth);

router.get('/', asyncRoute(async (req, res) => {
  const others = await User.find({ _id: { $ne: req.user._id }, role: 'student', status: 'active' });
  const matches = rankMatches(req.user, others).slice(0, 12).map((match) => ({
    score: match.score,
    mutual: match.mutual,
    reasons: match.reasons,
    overlapMinutes: match.overlapMinutes,
    teachThem: match.teachThem,
    learnFromThem: match.learnFromThem,
    user: presentUser(match.user),
  }));
  res.json({ matches });
}));

export default router;
