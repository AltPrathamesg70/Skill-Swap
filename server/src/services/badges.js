import { User } from '../models/User.js';
import { normSkill } from '../utils/skills.js';

const DEFINITIONS = [
  {
    key: 'first-swap',
    label: 'First Swap',
    hint: 'Complete your first exchange',
    target: 1,
    progress: (user) => Math.min(1, user.sessionCount || 0),
    earned: (user) => (user.sessionCount || 0) >= 1,
  },
  {
    key: 'mentor',
    label: 'Mentor',
    hint: 'Teach three sessions',
    target: 3,
    progress: (user) => user.taughtCount || 0,
    earned: (user) => (user.taughtCount || 0) >= 3,
  },
  {
    key: 'curious',
    label: 'Curious Mind',
    hint: 'Learn in three sessions',
    target: 3,
    progress: (user) => user.learnedCount || 0,
    earned: (user) => (user.learnedCount || 0) >= 3,
  },
  {
    key: 'polymath',
    label: 'Polymath',
    hint: 'Learn three different skills',
    target: 3,
    progress: (user) => (user.learnedSkills || []).length,
    earned: (user) => (user.learnedSkills || []).length >= 3,
  },
  {
    key: 'top-rated',
    label: 'Top Rated',
    hint: 'Hold a 4.5+ average across 3 reviews',
    target: 3,
    progress: (user) => user.ratingCount || 0,
    earned: (user) => (user.ratingCount || 0) >= 3 && (user.ratingAvg || 0) >= 4.5,
  },
  {
    key: 'reliable',
    label: 'Reliable',
    hint: 'Finish five exchanges',
    target: 5,
    progress: (user) => user.sessionCount || 0,
    earned: (user) => (user.sessionCount || 0) >= 5,
  },
];

export function badgeSnapshot(user) {
  return DEFINITIONS.map((def) => ({
    key: def.key,
    label: def.label,
    hint: def.hint,
    progress: def.progress(user),
    target: def.target,
    earned: def.earned(user),
  }));
}

export async function recomputeBadges(userId) {
  const user = await User.findById(userId);
  if (!user) return null;
  const previous = new Map((user.badges || []).map((badge) => [badge.key, badge.earnedAt]));
  user.badges = badgeSnapshot(user)
    .filter((badge) => badge.earned)
    .map((badge) => ({
      key: badge.key,
      label: badge.label,
      earnedAt: previous.get(badge.key) || new Date(),
    }));
  await user.save();
  return user;
}

export function rememberSkill(list, name) {
  const key = normSkill(name);
  if (!key) return list || [];
  const next = [...(list || [])];
  if (!next.some((item) => normSkill(item) === key)) next.push(name);
  return next;
}
