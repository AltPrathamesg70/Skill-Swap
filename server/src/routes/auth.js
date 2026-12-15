import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { asyncRoute, httpError } from '../utils/http.js';
import { presentUser } from '../utils/present.js';
import { cleanAvailability, cleanSkills } from '../utils/skills.js';

const router = Router();
const COLORS = ['#c4492c', '#1e6b57', '#1d4e89', '#8d5a12', '#7a3e6d', '#0e6e78', '#a33b4a', '#3d6b32'];

function cleanYear(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const year = Number(value);
  if (!Number.isInteger(year) || year < 1 || year > 6) throw httpError(400, 'Year must be between 1 and 6');
  return year;
}

router.post('/register', asyncRoute(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').toLowerCase().trim();
  const password = String(req.body.password || '');
  if (name.length < 2) throw httpError(400, 'Name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, 'Enter a valid email');
  if (password.length < 8) throw httpError(400, 'Password must be at least 8 characters');

  const canTeach = cleanSkills(req.body.canTeach, { blurb: true });
  const wantToLearn = cleanSkills(req.body.wantToLearn);
  if (!canTeach.length && !wantToLearn.length) {
    throw httpError(400, 'Add at least one skill you can teach or want to learn');
  }
  if (await User.findOne({ email })) throw httpError(409, 'An account with that email already exists');

  const user = await User.create({
    name: name.slice(0, 80),
    email,
    password: await bcrypt.hash(password, 10),
    college: String(req.body.college || '').trim().slice(0, 80),
    program: String(req.body.program || '').trim().slice(0, 80),
    year: cleanYear(req.body.year),
    bio: String(req.body.bio || '').trim().slice(0, 500),
    avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
    canTeach,
    wantToLearn,
    availability: cleanAvailability(req.body.availability || []),
  });

  res.status(201).json({ token: signToken(user), user: presentUser(user, 'self') });
}));

router.post('/login', asyncRoute(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw httpError(401, 'Email or password is incorrect');
  }
  if (user.status === 'suspended') throw httpError(403, 'This account is suspended. Contact the campus admin.');
  res.json({ token: signToken(user), user: presentUser(user, 'self') });
}));

router.get('/me', requireAuth, asyncRoute(async (req, res) => {
  res.json({ user: presentUser(req.user, 'self') });
}));

export default router;
