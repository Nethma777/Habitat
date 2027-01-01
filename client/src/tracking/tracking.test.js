import { amountWords, comparison, createSampleTracking, formatDay, isLogged, lastDays, localToday, suggestion, switchDay } from './tracking.js';

test('sample days never reach into the future', () => {
  const sample = createSampleTracking('2027-06-04');
  expect(sample.habits.map((h) => h.name)).toEqual(['Exercise', 'Read', 'Drink water', 'Stretch', 'Sleep by 11']);
  const days = Object.values(sample.entries).flatMap((entries) => Object.keys(entries));
  expect(days.length).toBeGreaterThan(10);
  expect(days.every((day) => day <= '2027-06-04')).toBe(true);
});
test('lists days across months and years', () => {
  expect(lastDays('2027-03-01', 2, 1)).toEqual(['2027-02-28', '2027-03-01', '2027-03-02']);
  expect(lastDays('2027-01-01', 2)).toEqual(['2026-12-31', '2027-01-01']);
  expect(formatDay('2027-06-03')).toBe('3 June');
});
test('today follows the time zone of the account', () => {
  const now = new Date('2027-01-01T20:00:00Z');
  expect(localToday(now, 'Asia/Colombo')).toBe('2027-01-02');
  expect(localToday(now, 'America/New_York')).toBe('2027-01-01');
});

const up = (target, more) => ({ type: 'amount', direction: 'up', target, unit: 'pages', suggestions: true, ...more });
const down = (target) => ({ ...up(target), direction: 'down' });
test('rule C-1: a suggestion is about 1% better than last time', () => {
  const cases = [
    [down(null), 180, 178], [down(120), 110, 120], [down(null), 0, 0], [down(null), 10, 9],
    [up(null), 6, 7], [up(null), 500, 505], [up(8), 7, 8], [up(8), 12, 8], [up(503), 500, 503], [up(8), null, 8], [up(null), null, null],
  ];
  for (const [habit, last, value] of cases) expect(suggestion(habit, last)?.value ?? null, JSON.stringify([habit, last])).toBe(value);
  expect(suggestion(up(8, { suggestions: false }), 7)).toBeNull();
  expect(suggestion({ type: 'check', suggestions: true }, 1)).toBeNull();
});
test('a comparison is kind, whatever the number', () => {
  expect(comparison(up(null), 9, 6)).toBe('9 pages, up from 6. Lovely!');
  expect(comparison(down(null), 5, 6)).toBe('5 pages, down from 6. Lovely!');
  expect(comparison(up(null), 6, 6)).toBe('Same as last time. Steady is good.');
  expect(comparison(up(null), 2, 6)).toBe('Logged. Every day counts, this one too.');
  expect(comparison(up(null), 2, null)).toBe('Your first one. Nice start!');
  expect(comparison(up(8), 8, 9)).toBe('You reached your target. Lovely!');
});
test('minutes are shown as hours and minutes', () => {
  expect(amountWords({ unit: 'minutes' }, 445)).toBe('7 h 25 min');
  expect(amountWords({ unit: 'minutes' }, 60)).toBe('1 h');
  expect(amountWords({ unit: 'minutes' }, 0)).toBe('0 min');
  expect(amountWords({ unit: null }, 3)).toBe('3');
});
test('a tick is on, off or off with a note', () => {
  const tick = { type: 'check' };
  expect(switchDay(undefined)).toEqual({ value: 1, note: '' });
  expect(switchDay({ value: 1, note: '' })).toBeNull();
  expect(switchDay({ value: 1, note: 'tired' })).toEqual({ value: 0, note: 'tired' });
  expect(isLogged(tick, { value: 0, note: 'tired' })).toBe(false);
  expect(isLogged(down(null), { value: 0, note: '' })).toBe(true);
});
