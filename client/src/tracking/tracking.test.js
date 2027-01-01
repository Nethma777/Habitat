import { createSampleTracking, toggleEntry, lastDays, formatDay } from './tracking.js';

const tracking = { habits: [{ id: 'read', name: 'Read', color: 'lilac' }], entries: { read: {} } };

test('marks and clears a day', () => {
  const marked = toggleEntry(tracking, 'read', '2027-06-03', '2027-06-04');
  expect(marked.entries.read['2027-06-03']).toBe(1);
  expect(toggleEntry(marked, 'read', '2027-06-03', '2027-06-04').entries.read['2027-06-03']).toBeUndefined();
  expect(tracking.entries.read).toEqual({});
});
test('refuses a future day', () => {
  expect(toggleEntry(tracking, 'read', '2027-06-05', '2027-06-04')).toBe(tracking);
});
test('marks a habit that has no history yet', () => {
  const empty = { ...tracking, entries: {} };
  expect(toggleEntry(empty, 'read', '2027-06-04', '2027-06-04').entries.read).toEqual({ '2027-06-04': 1 });
});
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
