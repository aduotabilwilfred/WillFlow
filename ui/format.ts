import { SessionHistoryItem } from '../types';

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

export const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} minute${min === 1 ? '' : 's'} ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

export const longDate = (d = new Date()) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export const shortDate = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === y.toDateString()) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`;
};

export const capitalise = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const minutes = (seconds: number) => Math.max(0, Math.round(seconds / 60));

/** Minutes practised on each day of the current week, Sunday first. */
export const weekActivity = (history: SessionHistoryItem[]) => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return names.map((name, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const key = day.toDateString();
    const secs = history.filter((h) => new Date(h.date).toDateString() === key).reduce((a, h) => a + h.durationSeconds, 0);
    return { name, minutes: secs / 60, isToday: key === today.toDateString(), isFuture: day > today };
  });
};

/** A 0–100 confidence score for a session, from its hesitation score and AI scores. */
export const confidenceScore = (h: SessionHistoryItem) => {
  const r = h.report;
  const hes = Math.max(0, 100 - Math.min(100, r.hesitationScore || 0));
  const parts = [hes];
  if (typeof r.fluencyScore === 'number' && r.fluencyScore > 0) parts.push(r.fluencyScore);
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
};
