const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function sameId(a, b) {
  return String(a || '') === String(b || '');
}

export function formatWhen(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function formatSlot(slot) {
  return `${DAYS[slot.weekday]} ${slot.start}–${slot.end}`;
}

export function dayName(index) {
  return DAY_NAMES[index] || '';
}

export function titleLevel(level) {
  if (!level) return '';
  return level.charAt(0).toUpperCase() + level.slice(1);
}

export function toLocalInput(value) {
  const date = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const REASON_LABELS = {
  fake_account: 'Fake account',
  harassment: 'Harassment',
  no_show: 'No-show',
  spam: 'Spam',
  other: 'Other',
};

export const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
