// The rules about days and numbers. Days are 'YYYY-MM-DD' text, so they compare in order and never shift with time zones.
const toUtc = (day) => new Date(`${day}T00:00:00Z`);
const toDay = (date) => date.toISOString().slice(0, 10);

export function addDays(day, count) {
  const date = toUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toDay(date);
}
export const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / 86_400_000);

export function isDay(text) {
  if (typeof text !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(text)) return false;
  const date = toUtc(text);
  return !Number.isNaN(date.getTime()) && toDay(date) === text; // 30 February turns into another day
}

// The date on the person's own calendar.
export const todayIn = (timeZone, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

// The first and last day of the week, month or year around a day.
export function periodOf(period, day, weekStart) {
  const [year, month] = day.split('-').map(Number);
  if (period === 'year') return [`${year}-01-01`, `${year}-12-31`];
  if (period === 'month') return [toDay(new Date(Date.UTC(year, month - 1, 1))), toDay(new Date(Date.UTC(year, month, 0)))];
  const back = (toUtc(day).getUTCDay() - (weekStart === 'sunday' ? 0 : 1) + 7) % 7;
  return [addDays(day, -back), addDays(day, 6 - back)];
}

// Rule C-2: how strong a day's colour is, from 0 to 3. Level 3 means the habit was done.
export function levelOf({ type, direction, target }, value, previous) {
  if (value === undefined || value === null) return 0;
  if (type === 'check') return value ? 3 : 0;
  const up = direction === 'up';
  if (up && value === 0) return 0;
  if (target === null) {
    if (previous === undefined || previous === null || previous === value) return 2;
    return value > previous === up ? 3 : 1;
  }
  if (up) return value >= target ? 3 : value >= target / 2 ? 2 : 1;
  if (value <= target) return 3;
  return target > 0 && value <= target * 1.25 ? 2 : 1;
}
