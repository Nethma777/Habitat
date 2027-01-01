// Days are 'YYYY-MM-DD' text, so they compare in order and never shift with time zones.
const toUtc = (day) => new Date(`${day}T00:00:00Z`);

export function addDays(day, count) {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / 86_400_000);

export function lastDays(today, count, ahead = 0) {
  return Array.from({ length: count + ahead }, (_, i) => addDays(today, i - count + 1));
}

export const formatDay = (day) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(toUtc(day));

export const formatMonth = (day) =>
  new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(toUtc(day));

export const weekdayLetter = (day) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'narrow', timeZone: 'UTC' }).format(toUtc(day));

export const formatLongDay = (day) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(toUtc(day)).replace(',', '');

// The date on the person's own calendar. Without a time zone, this device decides.
export const localToday = (now = new Date(), timeZone = undefined) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

export const monthOf = (year, month) => {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  return { start, end: new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10) };
};

const SAMPLE = [
  { id: 'exercise', name: 'Exercise', color: 'blue', pattern: '1101110110111' },
  { id: 'read', name: 'Read', color: 'lilac', pattern: '1011111011101' },
  { id: 'water', name: 'Drink water', color: 'teal', pattern: '1111011011110' },
  { id: 'stretch', name: 'Stretch', color: 'blush', pattern: '0110100110110' },
  { id: 'sleep', name: 'Sleep by 11', color: 'sage', pattern: '1101011011101' },
];

// Example history for previews of pages a person has not made yet. Today starts empty.
export function createSampleTracking(today) {
  const days = lastDays(today, 14).slice(0, -1);
  return {
    habits: SAMPLE.map(({ id, name, color }) => ({ id, name, color, type: 'check', isArchived: false })),
    entries: Object.fromEntries(
      SAMPLE.map(({ id, pattern }) => [
        id,
        Object.fromEntries(days.filter((_, i) => pattern[i] === '1').map((day) => [day, { value: 1, note: '' }])),
      ]),
    ),
    goals: [],
  };
}

// A cleared tick with a note stays, so the note is not lost.
export const switchDay = (entry) => (entry?.value ? (entry.note ? { value: 0, note: entry.note } : null) : { value: 1, note: entry?.note ?? '' });
export const isLogged = (habit, entry) => Boolean(entry) && (habit.type === 'amount' || entry.value === 1);

export function amountWords({ unit }, value) {
  if (unit !== 'minutes') return unit ? `${value} ${unit}` : `${value}`;
  const [hours, minutes] = [Math.floor(value / 60), value % 60];
  return [hours && `${hours} h`, (minutes || !hours) && `${minutes} min`].filter(Boolean).join(' ');
}

const reached = ({ direction, target }, value) => target !== null && (direction === 'up' ? value >= target : value <= target);

// Rule C-1: about 1% better than last time, and never past the habit's own target.
export function suggestion(habit, last) {
  const { type, direction, target, suggestions } = habit;
  if (type !== 'amount' || !suggestions) return null;
  if (last === null) return target === null ? null : { value: target, kind: 'start' };
  if (reached(habit, last)) return { value: target, kind: 'keep' };
  const up = direction === 'up';
  let value = Math.round(last * (up ? 1.01 : 0.99));
  if (value === last) value += up ? 1 : -1;
  value = Math.max(0, value);
  if (target !== null) value = up ? Math.min(value, target) : Math.max(value, target);
  return { value, kind: 'better' };
}

// After logging a number. A lower day is never called bad.
export function comparison(habit, value, last) {
  if (reached(habit, value)) return 'You reached your target. Lovely!';
  if (last === null) return 'Your first one. Nice start!';
  if (value === last) return 'Same as last time. Steady is good.';
  if (value > last !== (habit.direction === 'up')) return 'Logged. Every day counts, this one too.';
  const before = habit.unit === 'minutes' ? amountWords(habit, last) : last;
  return `${amountWords(habit, value)}, ${habit.direction === 'up' ? 'up' : 'down'} from ${before}. Lovely!`;
}
