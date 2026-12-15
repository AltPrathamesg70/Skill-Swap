import { LEVELS } from '../data/catalog.js';
import { httpError } from './http.js';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const SKILL_ALIASES = {
  reactjs: 'react',
  'react js': 'react',
  node: 'node',
  nodejs: 'node',
  'node js': 'node',
  js: 'javascript',
  'english speaking': 'spoken english',
  'graphic designing': 'graphic design',
  ui: 'ui design',
  ml: 'machine learning',
};

export function normSkill(name) {
  const value = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9+]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return SKILL_ALIASES[value] || value;
}

export function cleanSkills(list, { blurb = false } = {}) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const name = String(item?.name || '').trim().slice(0, 40);
    if (!name) continue;
    const key = normSkill(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const level = LEVELS.includes(item.level) ? item.level : 'intermediate';
    const row = { name, level };
    if (blurb) row.blurb = String(item.blurb || '').trim().slice(0, 160);
    out.push(row);
    if (out.length >= 8) break;
  }
  return out;
}

export function cleanAvailability(slots) {
  if (!Array.isArray(slots)) return [];
  return slots.slice(0, 21).map((slot) => {
    const weekday = Number(slot.weekday);
    const start = String(slot.start || '');
    const end = String(slot.end || '');
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
      throw httpError(400, 'Pick a valid weekday');
    }
    if (!TIME_RE.test(start) || !TIME_RE.test(end) || start >= end) {
      throw httpError(400, 'Each availability block needs an end time after the start');
    }
    return { weekday, start, end };
  });
}

export function skillNames(user, field) {
  return new Set((user?.[field] || []).map((skill) => normSkill(skill.name)));
}

export function hasSkill(list, name) {
  const key = normSkill(name);
  return (list || []).some((skill) => normSkill(skill.name) === key);
}

export function canonicalSkillName(list, name) {
  const key = normSkill(name);
  return (list || []).find((skill) => normSkill(skill.name) === key)?.name || '';
}

export function pairKey(a, b) {
  return [String(a), String(b)].sort().join(':');
}

export function meetingLinkFor(id) {
  return `https://meet.jit.si/SkillSwap${String(id).replace(/[^a-zA-Z0-9]/g, '').slice(-12)}`;
}

export function safeHttpUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
  } catch {
    /* ignore malformed links */
  }
  throw httpError(400, 'Meeting link must be an http(s) URL');
}

export function idOf(value) {
  return String(value?._id || value || '');
}
