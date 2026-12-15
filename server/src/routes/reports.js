import { Router } from 'express';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncRoute, httpError } from '../utils/http.js';

const router = Router();
router.use(requireAuth);

const REASONS = new Set(['fake_account', 'harassment', 'no_show', 'spam', 'other']);

router.post('/', asyncRoute(async (req, res) => {
  const reason = String(req.body.reason || '');
  if (!REASONS.has(reason)) throw httpError(400, 'Choose a report reason');
  const target = await User.findById(req.body.targetUserId);
  if (!target || target.role !== 'student') throw httpError(404, 'Student not found');
  if (String(target._id) === String(req.user._id)) throw httpError(400, 'You cannot report yourself');
  const existing = await Report.findOne({ reporter: req.user._id, targetUser: target._id, status: 'open' });
  if (existing) throw httpError(409, 'You already have an open report for this student');
  const report = await Report.create({
    reporter: req.user._id,
    targetUser: target._id,
    reason,
    details: String(req.body.details || '').trim().slice(0, 800),
  });
  res.status(201).json({ report: { id: report._id, status: report.status } });
}));

export default router;
