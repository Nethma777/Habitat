// Days are 'YYYY-MM-DD' text, so they compare in order and never shift with time zones.
const toUtc = (day) => new Date(`${day}T00:00:00Z`);

export function addDays(day, count) {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function lastDays(today, count, ahead = 0) {
  return Array.from({ length: count + ahead }, (_, i) => addDays(today, i - count + 1));
}

export const formatDay = (day) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(toUtc(day));

export const formatMonth = (day) =>
  new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(toUtc(day));

export const weekdayLetter = (day) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'narrow', timeZone: 'UTC' }).format(toUtc(day));

export function localToday(now = new Date()) {
  const two = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

const SAMPLE = [
  { id: 'exercise', name: 'Exercise', color: 'blue', pattern: '1101110110111' },
  { id: 'read', name: 'Read', color: 'lilac', pattern: '1011111011101' },
  { id: 'water', name: 'Drink water', color: 'teal', pattern: '1111011011110' },
  { id: 'stretch', name: 'Stretch', color: 'blush', pattern: '0110100110110' },
  { id: 'sleep', name: 'Sleep by 11', color: 'sage', pattern: '1101011011101' },
];

// Example history for the trial. Today starts empty.
export function createSampleTracking(today) {
  const days = lastDays(today, 14).slice(0, -1);
  return {
    habits: SAMPLE.map(({ id, name, color }) => ({ id, name, color })),
    entries: Object.fromEntries(
      SAMPLE.map(({ id, pattern }) => [
        id,
        Object.fromEntries(days.filter((_, i) => pattern[i] === '1').map((day) => [day, 1])),
      ]),
    ),
  };
}

export function toggleEntry(tracking, habitId, date, today) {
  if (date > today) return tracking;
  const entries = { ...tracking.entries[habitId] };
  if (entries[date]) delete entries[date];
  else entries[date] = 1;
  return { ...tracking, entries: { ...tracking.entries, [habitId]: entries } };
}
