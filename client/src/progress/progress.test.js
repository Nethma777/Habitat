import { LEVELS } from '../../../server/test/levels.js';
import { allLevels, comparePeriods, finishedBefore, levelOf, levelsOf, periodOf, periodTitle, readable, summarize } from './progress.js';

const READ = { id: 1, name: 'Read', color: 'lilac', type: 'check', unit: null, direction: null, target: null, startDate: '2027-06-01', archivedOn: null, isArchived: false };
const WATER = { ...READ, id: 2, name: 'Water', type: 'amount', unit: 'glasses', direction: 'up', target: 8 };
const on = (value = 1) => ({ value, note: '' });
const tracking = (changes) => ({ habits: [READ, WATER], entries: {}, moods: {}, goals: [], lastBefore: () => null, ...changes });
const JUNE = ['2027-06-01', '2027-06-30'];

test.each(LEVELS)('rule C-2: %s, %s, target %s: %s after %s is level %s', (type, direction, target, value, previous, level) => {
  expect(levelOf({ type, direction, target }, value, previous)).toBe(level);
});
test('without a target each day is compared with the time before, also from before the period', () => {
  const habit = { ...WATER, target: null };
  expect(levelsOf(habit, { '2027-05-30': on(9), '2027-06-02': on(5), '2027-06-04': on(6) }, 4, ...JUNE)).toEqual({ '2027-06-02': 3, '2027-06-04': 3 });
  expect(levelsOf(habit, { '2027-06-02': on(5) }, 6, ...JUNE)).toEqual({ '2027-06-02': 1 });
});
test('rule C-3: the share of active habits that were done', () => {
  const third = { ...READ, id: 3, startDate: '2027-06-03' };
  const old = { ...READ, id: 4, archivedOn: '2027-06-02' };
  const { levels, done, active } = allLevels(tracking({
    habits: [READ, WATER, third, old],
    entries: { 1: { '2027-06-01': on(), '2027-06-02': on(), '2027-06-03': on() }, 2: { '2027-06-01': on(8), '2027-06-02': on(3) }, 4: { '2027-06-01': on() } },
  }), ...JUNE);
  expect([levels['2027-06-01'], levels['2027-06-02'], levels['2027-06-03'], levels['2027-06-04']]).toEqual([3, 1, 1, 0]);
  expect([done['2027-06-02'], active['2027-06-02'], active['2027-06-03']]).toEqual([1, 3, 3]);
});
test('a day filled in before a habit began still counts it', () => {
  expect(allLevels(tracking({ habits: [READ], entries: { 1: { '2027-05-31': on() } } }), '2027-05-31', '2027-06-01').levels).toEqual({ '2027-05-31': 3, '2027-06-01': 0 });
});
test('periods, their names and the ones that just finished', () => {
  expect(periodOf('week', '2027-01-01', 'monday')).toEqual(['2026-12-28', '2027-01-03']);
  expect(periodOf('week', '2027-01-03', 'sunday')).toEqual(['2027-01-03', '2027-01-09']);
  expect(periodOf('month', '2028-02-10')).toEqual(['2028-02-01', '2028-02-29']);
  expect(periodTitle('month', '2027-06-01')).toBe('June 2027');
  expect(periodTitle('year', '2027-01-01')).toBe('2027');
  expect(periodTitle('week', '2027-06-07')).toBe('7 to 13 June');
  expect(periodTitle('week', '2026-12-28')).toBe('28 December to 3 January');
  // Joined on 20 December: only periods that ended since then are offered.
  const starts = (seen) => finishedBefore('2027-01-04', seen, 'monday').map(({ period, from }) => [period, from]);
  expect(starts('2026-12-20')).toEqual([['year', '2026-01-01'], ['month', '2026-12-01'], ['week', '2026-12-28']]);
  expect(starts('2027-01-01')).toEqual([['week', '2026-12-28']]);
  expect(starts('2027-01-04')).toEqual([]);
});
test('a summary counts days, moods and finished goals, and finds the best day', () => {
  const goal = { id: 1, title: 'Swim', period: 'month', start: JUNE[0], end: JUNE[1], isDone: true };
  const s = summarize(tracking({
    entries: { 1: { '2027-05-31': on(), '2027-06-01': on(), '2027-06-02': on(), '2027-06-05': on(0) }, 2: { '2027-06-02': on(3), '2027-06-03': on(8), '2027-06-04': on(2) } },
    moods: { '2027-06-01': { mood: 'good' }, '2027-06-02': { mood: 'good' }, '2027-06-03': { mood: 'hard' }, '2027-07-01': { mood: 'great' } },
    goals: [goal, { ...goal, id: 2, isDone: false }, { ...goal, id: 3, end: '2027-07-31' }],
  }), ...JUNE);
  expect(s.activeDays).toBe(4); // 1 to 4 June. A cleared tick with a note is not a logged habit.
  expect(s.best).toEqual({ day: '2027-06-03', count: 1 }); // a tie goes to the latest day
  expect(s.moods).toEqual({ great: 0, good: 2, okay: 0, hard: 1 });
  expect(s.goals.map((g) => g.id)).toEqual([1]);
  expect(s.habits.map(({ habit, done, best }) => [habit.name, done, best])).toEqual([['Read', 2, null], ['Water', 1, { day: '2027-06-03', value: 8 }]]);
  expect(s.hasData).toBe(true);
  expect(summarize(tracking(), ...JUNE)).toMatchObject({ activeDays: 0, best: null, hasData: false });
});
test('the best number follows the direction, and the latest wins a tie', () => {
  const less = { ...WATER, direction: 'down', target: null };
  const entries = { 2: { '2027-06-01': on(5), '2027-06-02': on(3), '2027-06-03': on(3), '2027-06-04': on(9) } };
  expect(summarize(tracking({ habits: [less], entries }), ...JUNE).habits[0].best).toEqual({ day: '2027-06-03', value: 3 });
});
test('a lower period is never called worse', () => {
  const words = (now, before) => comparePeriods('month', { activeDays: now, hasData: true }, { activeDays: before, hasData: true }, '2027-05-01');
  expect(words(12, 9)).toBe("That's 3 days more than in May.");
  expect(words(10, 9)).toBe("That's 1 day more than in May.");
  expect(words(9, 9)).toBe('The same as in May.');
  expect(words(4, 9)).toBe('In May it was 9. Every month has its own pace.');
  expect(comparePeriods('month', { activeDays: 4 }, { activeDays: 0, hasData: false }, '2027-05-01')).toBeNull();
  expect(comparePeriods('week', { activeDays: 4 }, { activeDays: 3, hasData: true }, '2027-05-31')).toBe("That's 1 day more than the week before.");
});
test('every day can be said in words', () => {
  const t = tracking({ entries: { 1: { '2027-06-02': on() }, 2: { '2027-06-02': on(6) } }, moods: { '2027-06-02': { mood: 'good' } } });
  const say = (show, day = '2027-06-02') => readable(t, show, ...JUNE)(day);
  expect(say('all')).toEqual({ level: 2, words: '1 of 2 habits done' });
  expect(say('2')).toEqual({ level: 2, words: '6 glasses' });
  expect(say('1')).toEqual({ level: 3, words: 'Done' });
  expect(say('1', '2027-06-03')).toEqual({ level: 0, words: 'Nothing logged' });
  expect(say('mood')).toEqual({ mood: 'good', level: 0, words: 'Good' });
  expect(say('mood', '2027-06-03')).toEqual({ mood: undefined, level: 0, words: 'No mood chosen' });
});
