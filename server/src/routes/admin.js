import { Router } from 'express';
import { Exchange } from '../models/Exchange.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncRoute, httpError } from '../utils/http.js';
import { presentUser } from '../utils/present.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/stats', asyncRoute(async (_req, res) => {
  const [students, suspended, openReports, sessions] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ status: 'suspended' }),
    Report.countDocuments({ status: 'open' }),
    Exchange.countDocuments({ status: { $in: ['scheduled', 'completed'] } }),
  ]);
  res.json({ students, suspended, openReports, sessions });
}));

router.get('/users', asyncRoute(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const filter = { role: 'student' };
  if (q) {
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { college: pattern }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
  const ids = users.map((user) => user._id);
  const reports = await Report.aggregate([
    { $match: { targetUser: { $in: ids }, status: 'open' } },
    { $group: { _id: '$targetUser', count: { $sum: 1 } } },
  ]);
  const counts = new Map(reports.map((row) => [String(row._id), row.count]));
  res.json({
    users: users.map((user) => ({
      ...presentUser(user, 'admin'),
      openReports: counts.get(String(user._id)) || 0,
    })),
  });
}));

router.patch('/users/:id', asyncRoute(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  if (user.role === 'admin') throw httpError(400, 'Admin accounts stay active');
  if (req.body.status !== undefined) {
    if (!['active', 'suspended'].includes(req.body.status)) throw httpError(400, 'Status must be active or suspended');
    user.status = req.body.status;
  }
  if (req.body.flaggedFake === true) {
    user.flaggedFake = true;
    user.status = 'suspended';
  }
  if (req.body.flaggedFake === false) user.flaggedFake = false;
  await user.save();
  res.json({ user: presentUser(user, 'admin') });
}));

router.get('/reports', asyncRoute(async (_req, res) => {
  const reports = await Report.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('reporter', 'name email avatarColor')
    .populate('targetUser', 'name email avatarColor status flaggedFake');
  res.json({
    reports: reports.map((report) => ({
      id: report._id,
      reason: report.reason,
      details: report.details,
      status: report.status,
      adminNote: report.adminNote,
      createdAt: report.createdAt,
      reporter: report.reporter ? presentUser(report.reporter, 'admin') : null,
      targetUser: report.targetUser ? presentUser(report.targetUser, 'admin') : null,
    })),
  });
}));

router.patch('/reports/:id', asyncRoute(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw httpError(404, 'Report not found');
  if (!['resolved', 'dismissed', 'open'].includes(req.body.status)) throw httpError(400, 'Unknown report status');
  report.status = req.body.status;
  report.adminNote = String(req.body.adminNote || report.adminNote || '').trim().slice(0, 500);
  if (req.body.status !== 'open') report.resolvedBy = req.user._id;
  await report.save();
  res.json({ report: { id: report._id, status: report.status, adminNote: report.adminNote } });
}));

export default router;
