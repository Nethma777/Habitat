import { act, renderHook, waitFor } from '@testing-library/react';
import { useTracking } from './useTracking.js';

const DAY = '2027-06-04';
const READ = { id: 1, name: 'Read', color: 'lilac', type: 'check', unit: null, direction: null, target: null, suggestions: true, startDate: '2027-01-01', isArchived: false, previous: null };
const WATER = { ...READ, id: 2, name: 'Water', type: 'amount', unit: 'glasses', direction: 'up', target: 8, previous: 4 };
let calls;
let answers;
beforeEach(() => {
  calls = [];
  answers = { 'GET /days': [200, { habits: [READ, WATER], entries: { 1: { '2027-06-03': { value: 1, note: '' } } }, moods: {}, goals: [] }] };
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    const key = `${method} ${url.replace('/api', '').split('?')[0]}`;
    calls.push([key, body && JSON.parse(body), url]);
    const answer = answers[key] ?? [200, { goals: [] }];
    if (answer === 'offline') throw new TypeError('Failed to fetch');
    const [status, json] = answer;
    return new Response(json ? JSON.stringify(json) : null, { status });
  }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear(); });
const sent = (key) => calls.filter(([k]) => k === key).map(([, body]) => body);
const open = async () => {
  const view = renderHook(() => useTracking(1, DAY));
  await waitFor(() => expect(view.result.current.ready).toBe(true));
  return view.result;
};
const entry = `PUT /habits/1/entries/${DAY}`;

test('a tick shows at once and is then saved', async () => {
  const result = await open();
  act(() => result.current.tick(READ, DAY));
  expect(result.current.entries[1][DAY]).toEqual({ value: 1, note: '' });
  expect(result.current.status).toBe('Saving');
  await waitFor(() => expect(result.current.status).toBe('Saved'));
  expect(sent(entry)).toEqual([{ value: 1, note: '' }]);
  act(() => result.current.tick(READ, DAY));
  expect(result.current.entries[1][DAY]).toBeUndefined();
  await waitFor(() => expect(sent(`DELETE /habits/1/entries/${DAY}`)).toHaveLength(1));
});
test('without internet a tick is kept on the device and sent later, even after closing', async () => {
  answers[entry] = 'offline';
  const first = renderHook(() => useTracking(1, DAY));
  await waitFor(() => expect(first.result.current.ready).toBe(true));
  act(() => first.result.current.tick(READ, DAY));
  await waitFor(() => expect(first.result.current.status).toBe('Not saved yet'));
  first.unmount();
  delete answers[entry];
  const result = await open();
  await waitFor(() => expect(result.current.status).toBe('Saved'));
  expect(result.current.entries[1][DAY].value).toBe(1);
  expect(sent(entry)).toHaveLength(2);
});
test('a tick made just as Habitat locks is kept, and sent after unlocking', async () => {
  answers[entry] = [423, { error: 'Habitat is locked.' }];
  const first = renderHook(() => useTracking(1, DAY));
  await waitFor(() => expect(first.result.current.ready).toBe(true));
  act(() => first.result.current.tick(READ, DAY));
  await waitFor(() => expect(first.result.current.status).toBe('Not saved yet'));
  first.unmount();
  delete answers[entry];
  const result = await open();
  await waitFor(() => expect(result.current.status).toBe('Saved'));
  expect(result.current.entries[1][DAY].value).toBe(1);
});
test('a waiting tick is sent when the internet returns', async () => {
  answers[entry] = 'offline';
  const result = await open();
  act(() => result.current.tick(READ, DAY));
  await waitFor(() => expect(result.current.status).toBe('Not saved yet'));
  delete answers[entry];
  act(() => { window.dispatchEvent(new Event('online')); });
  await waitFor(() => expect(result.current.status).toBe('Saved'));
});
test('a refused tick goes back and says why', async () => {
  answers[entry] = [400, { error: 'You can fill in today or any earlier day.' }];
  const result = await open();
  act(() => result.current.tick(READ, DAY));
  await waitFor(() => expect(result.current.problem).toBe('You can fill in today or any earlier day.'));
  expect(result.current.entries[1][DAY]).toBeUndefined();
  expect(result.current.status).toBe('Saved');
});
test('quick changes end on the last one', async () => {
  const result = await open();
  for (const value of [1, 2, 3]) act(() => result.current.log(WATER, DAY, value));
  await waitFor(() => expect(result.current.status).toBe('Saved'));
  expect(result.current.entries[2][DAY].value).toBe(3);
  expect(sent(`PUT /habits/2/entries/${DAY}`).at(-1)).toEqual({ value: 3, note: '' });
});
test('future days are never sent', async () => {
  const result = await open();
  act(() => result.current.tick(READ, '2027-06-05'));
  expect(result.current.entries[1]['2027-06-05']).toBeUndefined();
  expect(calls.filter(([key]) => key.startsWith('PUT'))).toEqual([]);
});
test('a mood can be chosen and cleared', async () => {
  const result = await open();
  act(() => result.current.setMood(DAY, 'good'));
  expect(result.current.moods[DAY]).toEqual({ mood: 'good', note: '' });
  act(() => result.current.setMood(DAY, null));
  expect(result.current.moods[DAY]).toBeUndefined();
  await waitFor(() => expect(sent(`DELETE /moods/${DAY}`)).toHaveLength(1));
});
test('saving a day updates the goals that follow the habit', async () => {
  const goal = { id: 5, title: 'Read', period: 'month', start: '2027-06-01', end: '2027-06-30', habitId: 1, targetDays: 3, doneDays: 1, isDone: false };
  answers['GET /days'][1].goals = [goal];
  answers[entry] = [200, { goals: [{ ...goal, doneDays: 2 }] }];
  const result = await open();
  act(() => result.current.tick(READ, DAY));
  await waitFor(() => expect(result.current.goals[0].doneDays).toBe(2));
});
test('knows the last entry before a day, also from before the loaded days', async () => {
  const result = await open();
  expect(result.current.lastBefore(WATER, DAY)).toBe(4);
  act(() => result.current.log(WATER, '2027-06-02', 6));
  expect(result.current.lastBefore(WATER, DAY)).toBe(6);
  expect(result.current.lastBefore(WATER, '2027-06-02')).toBe(4);
});
test('older days are loaded when they are needed', async () => {
  const result = await open();
  const loads = () => calls.filter(([key]) => key === 'GET /days').length;
  expect(loads()).toBe(1);
  act(() => result.current.need('2027-06-01', DAY));
  expect(loads()).toBe(1);
  await act(async () => result.current.need('2026-01-01', '2026-01-31'));
  expect(loads()).toBe(2);
});
test('a full device does not stop a tick from being saved', async () => {
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
  const result = await open();
  act(() => result.current.tick(READ, DAY));
  await waitFor(() => expect(result.current.status).toBe('Saved'));
  expect(sent(entry)).toHaveLength(1);
  full.mockRestore();
});
test('a whole year can be loaded, and is only covered once it has arrived', async () => {
  const result = await open();
  expect(result.current.covers('2027-05-10', DAY)).toBe(true);
  expect(result.current.covers('2025-01-01', '2025-12-31')).toBe(false);
  await act(() => result.current.need('2025-01-01', '2025-12-31'));
  expect(result.current.covers('2025-01-01', '2025-12-31')).toBe(true);
  const asked = new URL(calls.at(-1)[2], 'http://x').searchParams;
  const length = (new Date(asked.get('to')) - new Date(asked.get('from'))) / 86_400_000;
  expect(length).toBeGreaterThan(364);
  expect(length).toBeLessThanOrEqual(400); // the most the server gives at once
});
test('logging a day before a habit began moves its beginning', async () => {
  const result = await open();
  act(() => result.current.tick(READ, '2026-12-30'));
  expect(result.current.habits[0].startDate).toBe('2026-12-30');
  await waitFor(() => expect(result.current.status).toBe('Saved'));
  expect(result.current.habits[0].startDate).toBe('2026-12-30');
});
