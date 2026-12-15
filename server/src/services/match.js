import { normSkill } from '../utils/skills.js';

const LEVEL_RANK = { beginner: 1, intermediate: 2, advanced: 3 };

function toMinutes(hhmm) {
  const [hours, minutes] = String(hhmm).split(':').map(Number);
  return hours * 60 + minutes;
}

function intervalOverlap(a, b) {
  const start = Math.max(toMinutes(a.start), toMinutes(b.start));
  const end = Math.min(toMinutes(a.end), toMinutes(b.end));
  return Math.max(0, end - start);
}

export function availabilityOverlapMinutes(left = [], right = []) {
  let total = 0;
  for (const slotA of left) {
    for (const slotB of right) {
      if (Number(slotA.weekday) === Number(slotB.weekday)) total += intervalOverlap(slotA, slotB);
    }
  }
  return total;
}

function skillList(skills) {
  return skills.map((skill) => skill.name).join(', ');
}

function complementary(teacherSkills, learnerSkills) {
  const matches = [];
  for (const want of learnerSkills || []) {
    const taught = (teacherSkills || []).find((skill) => normSkill(skill.name) === normSkill(want.name));
    if (!taught) continue;
    matches.push({
      name: taught.name,
      teacherLevel: taught.level || 'intermediate',
      learnerLevel: want.level || 'beginner',
    });
  }
  return matches;
}

/**
 * Rank how useful a swap between two students would be.
 * Mutual teaching (each person offers a skill the other wants) dominates.
 * Level fit, shared free time, ratings, and the same college add smaller weights.
 * Returns null when there is no skill overlap in either direction.
 */
export function scorePair(me, other) {
  if (!me || !other) return null;
  if (me.id && other.id && String(me.id) === String(other.id)) return null;
  if (other.role === 'admin' || other.status === 'suspended' || me.role === 'admin') return null;

  const learnFromThem = complementary(other.canTeach, me.wantToLearn);
  const teachThem = complementary(me.canTeach, other.wantToLearn);
  if (!learnFromThem.length && !teachThem.length) return null;

  let score = 0;
  const reasons = [];
  const mutual = learnFromThem.length > 0 && teachThem.length > 0;

  if (mutual) {
    score += 42;
    reasons.push(`Mutual swap: you teach ${skillList(teachThem)} and learn ${skillList(learnFromThem)}`);
  } else if (learnFromThem.length) {
    score += 16;
    reasons.push(`They can teach you ${skillList(learnFromThem)}`);
  } else {
    score += 12;
    reasons.push(`They want to learn ${skillList(teachThem)} from you`);
  }

  for (const skill of learnFromThem) {
    const gap = (LEVEL_RANK[skill.teacherLevel] || 2) - (LEVEL_RANK[skill.learnerLevel] || 1);
    if (gap >= 1) {
      score += 10;
      reasons.push(`${skill.name}: they are ${skill.teacherLevel}, ahead of your ${skill.learnerLevel} goal`);
    } else if (gap === 0) {
      score += 6;
    } else {
      score += 2;
    }
  }

  for (const skill of teachThem) {
    const gap = (LEVEL_RANK[skill.teacherLevel] || 2) - (LEVEL_RANK[skill.learnerLevel] || 1);
    score += gap >= 0 ? 7 : 3;
  }

  const overlapMinutes = availabilityOverlapMinutes(me.availability, other.availability);
  if (overlapMinutes >= 30) {
    score += Math.min(18, Math.round(overlapMinutes / 30));
    const hours = Math.round((overlapMinutes / 60) * 10) / 10;
    reasons.push(`${hours}h a week of overlapping free time`);
  }

  if ((other.ratingCount || 0) >= 1) {
    score += Math.round((other.ratingAvg || 0) * 2);
    const noun = other.ratingCount === 1 ? 'review' : 'reviews';
    reasons.push(`${Number(other.ratingAvg).toFixed(1)} average from ${other.ratingCount} ${noun}`);
  }

  if (me.college && other.college && me.college.toLowerCase() === other.college.toLowerCase()) {
    score += 5;
    reasons.push(`Also at ${other.college}`);
  }

  if ((other.taughtCount || 0) >= 3) {
    score += 4;
    reasons.push('Experienced campus mentor');
  }

  return { score, reasons, teachThem, learnFromThem, overlapMinutes, mutual };
}

export function toMatchable(user) {
  return {
    id: String(user._id || user.id),
    role: user.role,
    status: user.status,
    college: user.college,
    canTeach: user.canTeach || [],
    wantToLearn: user.wantToLearn || [],
    availability: user.availability || [],
    ratingAvg: user.ratingAvg || 0,
    ratingCount: user.ratingCount || 0,
    taughtCount: user.taughtCount || 0,
  };
}

export function rankMatches(me, others) {
  const mine = toMatchable(me);
  return others
    .map((other) => {
      const match = scorePair(mine, toMatchable(other));
      if (!match) return null;
      return { user: other, ...match };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || b.overlapMinutes - a.overlapMinutes);
}
