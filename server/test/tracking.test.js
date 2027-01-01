import { afterAll, expect, test } from 'vitest';
import { addDays, levelOf, periodOf, todayIn } from '../src/tracking/rules.js';
import { person, setup } from './helpers.js';

const { pool, browser } = setup();
afterAll(() => pool.end());

const ZONE = 'Asia/Colombo';
const today = todayIn(ZONE);
const ago = (days) => addDays(today, -days);
async function member() {
  const b = browser();
  await b.post('/api/signup').send(person({ timeZone: ZONE }));
  return b;
}
const TICK = { name: 'Read', color: 'lilac', type: 'check', unit: null, direction: null, target: null, suggestions: true };
const WATER = { name: 'Water', color: 'teal', type: 'amount', unit: 'glasses', direction: 'up', target: 8, suggestions: true };
const makeHabit = async (b, details = TICK) => (await b.post('/api/habits').send(details)).body.habit;
const log = (b, habit, day, value = 1, note = '') => b.put(`/api/habits/${habit.id}/entries/${day}`).send({ value, note });
const days = async (b, from = ago(20), to = today) => (await b.get(`/api/days?from=${from}&to=${to}`)).body;
const GOAL = { title: 'Finish a book', category: 'Hobby', period: 'month', date: today, habitId: null, targetDays: null };
const makeGoal = async (b, changes) => (await b.post('/api/goals').send({ ...GOAL, ...changes })).body.goal;

test('today follows the time zone', () => {
  const now = new Date('2027-01-01T20:00:00Z');
  expect(todayIn('Asia/Colombo', now)).toBe('2027-01-02');
  expect(todayIn('America/New_York', now)).toBe('2027-01-01');
});
test('weeks, months and years start and end on the right days', () => {
  expect(periodOf('week', '2027-01-01', 'monday')).toEqual(['2026-12-28', '2027-01-03']);
  expect(periodOf('week', '2027-01-03', 'sunday')).toEqual(['2027-01-03', '2027-01-09']);
  expect(periodOf('month', '2028-02-10', 'monday')).toEqual(['2028-02-01', '2028-02-29']);
  expect(periodOf('year', '2027-06-04', 'monday')).toEqual(['2027-01-01', '2027-12-31']);
});
test('rule C-2: colour levels', () => {
  const tick = { type: 'check' };
  const up = (target) => ({ type: 'amount', direction: 'up', target });
  const down = (target) => ({ type: 'amount', direction: 'down', target });
  const cases = [
    [tick, undefined, null, 0], [tick, 0, null, 0], [tick, 1, null, 3],
    [up(8), 0, null, 0], [up(8), 3, null, 1], [up(8), 4, null, 2], [up(8), 7, null, 2], [up(8), 8, null, 3],
    [down(100), undefined, null, 0], [down(100), 126, null, 1], [down(100), 125, null, 2], [down(100), 100, null, 3], [down(0), 0, null, 3], [down(0), 1, null, 1],
    [up(null), 5, null, 2], [up(null), 5, 4, 3], [up(null), 5, 5, 2], [up(null), 5, 6, 1], [up(null), 0, 0, 0],
    [down(null), 5, 6, 3], [down(null), 5, 4, 1], [down(null), 0, 0, 2],
  ];
  for (const [habit, value, previous, level] of cases) expect(levelOf(habit, value, previous), JSON.stringify([habit, value, previous])).toBe(level);
});

test('a habit can be made, changed, hidden and deleted', async () => {
  const b = await member();
  const made = await b.post('/api/habits').send(WATER);
  expect(made.status).toBe(201);
  expect(made.body.habit).toEqual({ id: expect.any(Number), ...WATER, startDate: today, isArchived: false, previous: null });
  const habit = made.body.habit;
  await log(b, habit, ago(1), 6);
  const changed = await b.patch(`/api/habits/${habit.id}`).send({ name: 'Drink water', target: null, isArchived: true });
  expect(changed.body.habit).toMatchObject({ name: 'Drink water', target: null, isArchived: true, unit: 'glasses' });
  expect((await days(b)).entries[habit.id]).toEqual({ [ago(1)]: { value: 6, note: '' } });
  expect((await b.patch(`/api/habits/${habit.id}`).send({ isArchived: false })).body.habit).toMatchObject({ isArchived: false, target: null });
  expect((await b.delete(`/api/habits/${habit.id}`)).status).toBe(204);
  expect((await pool.query('SELECT 1 FROM entries WHERE habit_id = $1', [habit.id])).rows).toHaveLength(0);
});
test.each([
  ['name', ' '], ['color', 'neon'], ['type', 'x'], ['target', -1], ['target', 1.5], ['direction', 'sideways'], ['unit', 'a'.repeat(21)],
])('a habit with a wrong %s (%j) is refused', async (field, value) => {
  const answer = await (await member()).post('/api/habits').send({ ...WATER, [field]: value });
  expect(answer.status).toBe(400);
  expect(Object.keys(answer.body.fields)).toEqual([field]);
});

test('a day holds one entry, which can be changed and cleared', async () => {
  const b = await member();
  const habit = await makeHabit(b);
  expect((await log(b, habit, today, 1, 'chapter six 📖')).status).toBe(200);
  await log(b, habit, today, 0, 'too tired');
  expect((await days(b)).entries[habit.id]).toEqual({ [today]: { value: 0, note: 'too tired' } });
  expect((await b.delete(`/api/habits/${habit.id}/entries/${today}`)).status).toBe(200);
  expect((await b.delete(`/api/habits/${habit.id}/entries/${today}`)).status).toBe(200); // trying again is harmless
  expect((await days(b)).entries).toEqual({});
});
test('past days can be filled in, but never a future or impossible day', async () => {
  const b = await member();
  const habit = await makeHabit(b);
  await log(b, habit, ago(300));
  expect((await days(b)).habits[0].startDate).toBe(ago(300)); // it was active then
  for (const day of [addDays(today, 1), '2027-02-30', 'today']) {
    expect((await log(b, habit, day)).status, day).toBe(400);
    expect((await b.put(`/api/moods/${day}`).send({ mood: 'good', note: '' })).status, day).toBe(400);
  }
});
test.each([[TICK, 2], [WATER, -1], [WATER, 2.5], [WATER, '6'], [WATER, 1e9]])('a wrong amount is refused (%#)', async (details, value) => {
  const b = await member();
  expect((await log(b, await makeHabit(b, details), today, value)).status).toBe(400);
});
test('a note has up to 500 characters', async () => {
  const b = await member();
  const habit = await makeHabit(b);
  expect((await log(b, habit, today, 1, 'අ'.repeat(500))).status).toBe(200);
  expect((await log(b, habit, today, 1, 'a'.repeat(501))).status).toBe(400);
});
test('each habit knows its last entry before the days asked for', async () => {
  const b = await member();
  const habit = await makeHabit(b, WATER);
  await log(b, habit, ago(9), 3);
  await log(b, habit, ago(8), 5);
  await log(b, habit, ago(2), 7);
  const answer = await days(b, ago(5));
  expect(answer.habits[0].previous).toBe(5);
  expect(answer.entries[habit.id]).toEqual({ [ago(2)]: { value: 7, note: '' } });
});

test('a day has one mood, which can be changed and cleared', async () => {
  const b = await member();
  await b.put(`/api/moods/${today}`).send({ mood: 'hard', note: 'long day' });
  await b.put(`/api/moods/${today}`).send({ mood: 'okay', note: '' });
  expect((await days(b)).moods).toEqual({ [today]: { mood: 'okay', note: '' } });
  expect((await b.put(`/api/moods/${today}`).send({ mood: 'bad', note: '' })).status).toBe(400);
  expect((await b.delete(`/api/moods/${today}`)).status).toBe(204);
  expect((await days(b)).moods).toEqual({});
});

test('a goal belongs to a week, month or year and can be ticked', async () => {
  const b = await member();
  const goal = await makeGoal(b);
  const [start, end] = periodOf('month', today, 'monday');
  expect(goal).toEqual({
    id: expect.any(Number), title: 'Finish a book', category: 'Hobby', period: 'month', start, end,
    nextEnd: periodOf('month', addDays(end, 1), 'monday')[1], habitId: null, targetDays: null, doneDays: null, isDone: false, isCarried: false,
  });
  expect((await b.patch(`/api/goals/${goal.id}`).send({ isDone: true })).body.goal.isDone).toBe(true);
  expect((await b.patch(`/api/goals/${goal.id}`).send({ isDone: false, category: 'Study' })).body.goal).toMatchObject({ isDone: false, category: 'Study' });
  expect((await days(b)).goals.map((g) => g.id)).toEqual([goal.id]);
  expect((await b.delete(`/api/goals/${goal.id}`)).status).toBe(204);
  expect((await days(b)).goals).toEqual([]);
});
test('rule C-4: a linked goal counts its days by itself', async () => {
  const b = await member();
  const habit = await makeHabit(b, WATER);
  const goal = await makeGoal(b, { period: 'year', habitId: habit.id, targetDays: 1 });
  expect(goal).toMatchObject({ doneDays: 0, isDone: false });
  await log(b, habit, goal.start > ago(400) ? addDays(goal.start, -1) : ago(400), 9); // before the goal began
  await log(b, habit, today, 7); // not enough
  expect((await days(b)).goals[0]).toMatchObject({ doneDays: 0, isDone: false });
  const answer = await log(b, habit, today, 8);
  expect(answer.body.goals).toEqual([expect.objectContaining({ id: goal.id, doneDays: 1, isDone: true })]);
  expect((await log(b, habit, today, 2)).body.goals[0]).toMatchObject({ doneDays: 0, isDone: false });
  await b.delete(`/api/habits/${habit.id}`);
  expect((await days(b)).goals[0]).toMatchObject({ habitId: null, doneDays: null, isDone: false });
});
test('a goal cannot ask for more days than its period has', async () => {
  const b = await member();
  const habit = await makeHabit(b);
  const answer = await b.post('/api/goals').send({ ...GOAL, period: 'week', habitId: habit.id, targetDays: 8 });
  expect(answer.status).toBe(400);
  expect(Object.keys(answer.body.fields)).toEqual(['targetDays']);
});
test('an unfinished goal can be brought along once, and the original stays', async () => {
  const b = await member();
  const goal = await makeGoal(b, { period: 'week', date: ago(7) });
  const first = await b.post(`/api/goals/${goal.id}/carry`);
  const again = await b.post(`/api/goals/${goal.id}/carry`); // a double tap
  const [start, end] = periodOf('week', today, 'monday');
  expect(first.body.goal).toMatchObject({ title: goal.title, start, end, isDone: false });
  expect(again.body.goal.id).toBe(first.body.goal.id);
  const { goals } = await days(b);
  expect(goals).toHaveLength(2);
  expect(goals.find((g) => g.id === goal.id)).toMatchObject({ isCarried: true, start: goal.start });
  await b.patch(`/api/goals/${first.body.goal.id}`).send({ isDone: true });
  expect((await b.post(`/api/goals/${first.body.goal.id}/carry`)).status).toBe(409);
});

test('nobody can see or change what another person tracks', async () => {
  const [maya, leo] = [await member(), await member()];
  const habit = await makeHabit(maya);
  const goal = await makeGoal(maya);
  await log(maya, habit, today);
  await maya.put(`/api/moods/${today}`).send({ mood: 'great', note: '' });
  expect(await days(leo)).toMatchObject({ habits: [], entries: {}, moods: {}, goals: [] });
  const tries = [
    leo.patch(`/api/habits/${habit.id}`).send({ name: 'x' }), leo.delete(`/api/habits/${habit.id}`),
    log(leo, habit, today, 0), leo.delete(`/api/habits/${habit.id}/entries/${today}`),
    leo.patch(`/api/goals/${goal.id}`).send({ isDone: true }), leo.delete(`/api/goals/${goal.id}`), leo.post(`/api/goals/${goal.id}/carry`),
  ];
  for (const answer of await Promise.all(tries)) expect(answer.status).toBe(404);
  expect((await leo.post('/api/goals').send({ ...GOAL, habitId: habit.id, targetDays: 2 })).status).toBe(400);
  const own = await makeGoal(leo);
  expect((await leo.patch(`/api/goals/${own.id}`).send({ habitId: habit.id, targetDays: 2 })).status).toBe(400);
  expect((await days(maya)).entries[habit.id][today].value).toBe(1);
  for (const path of ['/api/days', '/api/habits/1', '/api/goals/1', `/api/moods/${today}`]) expect((await browser().delete(path)).status).toBe(401);
});
test('odd dates and addresses are refused, not a crash', async () => {
  const b = await member();
  for (const query of ['', '?from=x&to=y', `?from=${today}&to=${ago(1)}`, `?from=${ago(500)}&to=${today}`]) expect((await b.get(`/api/days${query}`)).status).toBe(400);
  expect((await b.patch('/api/habits/99999999999').send({})).status).toBe(404);
});
