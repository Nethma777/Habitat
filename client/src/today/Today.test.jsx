import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Journals from '../journals/Journals.jsx';

const DAY = '2027-06-04';
const J = { id: 3, name: 'My 2027', year: 2027, cover: 'sea', theme: 'sea', isArchived: false, pageCount: 0 };
const READ = { id: 1, name: 'Read', color: 'lilac', type: 'check', unit: null, direction: null, target: null, suggestions: true, startDate: '2027-01-01', isArchived: false, previous: null };
const WATER = { ...READ, id: 2, name: 'Water', type: 'amount', unit: 'glasses', direction: 'up', target: 8, previous: 5 };
const GOAL = { id: 5, title: 'Finish a book', category: 'Hobby', period: 'month', start: '2027-06-01', end: '2027-06-30', nextEnd: '2027-07-31', habitId: null, targetDays: null, doneDays: null, isDone: false, isCarried: false };
let calls;
let days;
let answers;
beforeEach(() => {
  calls = [];
  answers = {};
  days = { habits: [READ, WATER], entries: {}, moods: {}, goals: [GOAL] };
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    const key = `${method} ${url.replace('/api', '').split('?')[0]}`;
    calls.push([key, body && JSON.parse(body)]);
    const [status, json] = answers[key] ?? { 'GET /journals': [200, { journals: [J] }], 'GET /days': [200, days] }[key] ?? [200, { goals: [] }];
    return new Response(json ? JSON.stringify(json) : null, { status });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); window.history.replaceState(null, '', '/'); });
const sent = (key) => calls.filter(([k]) => k === key).map(([, body]) => body);
const open = async (hash = '#/') => {
  window.history.replaceState(null, '', hash);
  render(<Journals userId={1} today={DAY} />);
  await screen.findByRole('heading', { level: 1 });
};

test('today is the first screen, with habits, mood, goals and a way to write', async () => {
  await open('');
  expect(screen.getByRole('heading', { name: 'Friday 4 June' })).toBeVisible();
  for (const name of ['How was today?', 'Habits', 'Goals', 'Write']) expect(screen.getByRole('heading', { name })).toBeVisible();
  expect(screen.queryByText(/Day after/)).toBeNull();
});
test('one tap logs a habit, and another clears it', async () => {
  await open();
  const read = screen.getByRole('button', { name: 'Read' });
  await userEvent.click(read);
  expect(read).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() => expect(sent(`PUT /habits/1/entries/${DAY}`)).toEqual([{ value: 1, note: '' }]));
  await userEvent.click(read);
  expect(read).toHaveAttribute('aria-pressed', 'false');
});
test('a number gets a suggestion first and a kind word after', async () => {
  await open();
  expect(screen.getByText('Try 6 glasses this time.')).toBeVisible();
  await userEvent.type(screen.getByLabelText('Water, glasses'), '12{Enter}');
  expect(screen.getByText('You reached your target. Lovely!')).toBeVisible();
  await waitFor(() => expect(sent(`PUT /habits/2/entries/${DAY}`)).toEqual([{ value: 12, note: '' }]));
  await userEvent.click(screen.getByLabelText('Water: 1 less'));
  expect(screen.getByLabelText('Water, glasses')).toHaveValue(11);
  await userEvent.clear(screen.getByLabelText('Water, glasses'));
  await userEvent.tab();
  await waitFor(() => expect(sent(`DELETE /habits/2/entries/${DAY}`)).toHaveLength(1));
});
test('time is typed in hours and minutes and sent in minutes', async () => {
  days.habits = [{ ...WATER, name: 'Sleep', unit: 'minutes', target: 480, previous: null }];
  await open();
  await userEvent.type(screen.getByLabelText('Sleep, hours'), '7');
  await userEvent.type(screen.getByLabelText('Sleep, minutes'), '25{Enter}');
  await waitFor(() => expect(sent(`PUT /habits/2/entries/${DAY}`).at(-1)).toEqual({ value: 445, note: '' }));
});
test('a note can be added to a habit', async () => {
  await open();
  await userEvent.click(screen.getByLabelText('Add a note to Read'));
  await userEvent.type(screen.getByLabelText('Note for Read'), 'too tired');
  await userEvent.tab();
  await waitFor(() => expect(sent(`PUT /habits/1/entries/${DAY}`).at(-1)).toEqual({ value: 0, note: 'too tired' }));
  expect(screen.getByRole('button', { name: 'Read' })).toHaveAttribute('aria-pressed', 'false');
});
test('a mood can be chosen with a note, and taken back', async () => {
  await open();
  await userEvent.click(screen.getByRole('button', { name: 'Hard' }));
  await userEvent.type(screen.getByLabelText('A note about the day'), 'long');
  await userEvent.tab();
  await waitFor(() => expect(sent(`PUT /moods/${DAY}`).at(-1)).toEqual({ mood: 'hard', note: 'long' }));
  await userEvent.click(screen.getByRole('button', { name: 'Hard' }));
  await waitFor(() => expect(sent(`DELETE /moods/${DAY}`)).toHaveLength(1));
});
test('an earlier day can be filled in, and a future address shows today', async () => {
  await open('#/day/2027-06-02');
  expect(screen.getByRole('heading', { name: 'Wednesday 2 June' })).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Read' }));
  await waitFor(() => expect(sent('PUT /habits/1/entries/2027-06-02')).toHaveLength(1));
  await userEvent.click(screen.getByText('Day after →'));
  expect(await screen.findByRole('heading', { name: 'Thursday 3 June' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Read' })).toHaveAttribute('aria-pressed', 'false');
  window.location.hash = '/day/2027-06-09';
  expect(await screen.findByRole('heading', { name: 'Friday 4 June' })).toBeVisible();
});
test('someone new starts from a ready-made habit and can change it first', async () => {
  days = { habits: [], entries: {}, moods: {}, goals: [] };
  answers['POST /habits'] = [201, { habit: WATER }];
  await open();
  await userEvent.click(screen.getByRole('button', { name: 'Drink water' }));
  const name = screen.getByLabelText('Habit');
  await userEvent.clear(name);
  await userEvent.type(name, 'Water');
  await userEvent.click(screen.getByLabelText('Target: 1 less'));
  days = { ...days, habits: [WATER] };
  await userEvent.click(screen.getByRole('button', { name: 'Add habit' }));
  expect(await screen.findByLabelText('Water, glasses')).toBeVisible();
  expect(sent('POST /habits')).toEqual([{ name: 'Water', color: 'teal', type: 'amount', unit: 'glasses', direction: 'up', target: 7, suggestions: true }]);
});
test('goals are grouped by kind, ticked, and show their days when a habit counts them', async () => {
  days.goals = [GOAL, { ...GOAL, id: 6, title: 'Exercise 15 days', category: 'Health', habitId: 1, targetDays: 15, doneDays: 9 }, { ...GOAL, id: 7, title: 'July', start: '2027-07-01', end: '2027-07-31' }];
  answers['PATCH /goals/5'] = [200, { goal: { ...GOAL, isDone: true } }];
  await open();
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Health', 'Hobby']);
  expect(screen.getByText('9 of 15 days')).toBeVisible();
  expect(screen.queryByText('July')).toBeNull();
  await userEvent.click(screen.getByLabelText('Finish a book'));
  await waitFor(() => expect(screen.getByLabelText('Finish a book')).toBeChecked());
});
test('a goal can be added with a habit that counts it', async () => {
  answers['POST /goals'] = [201, { goal: { ...GOAL, id: 8, title: 'Read a lot', period: 'week', start: '2027-05-31', end: '2027-06-06', habitId: 1, targetDays: 4, doneDays: 0 } }];
  await open();
  await userEvent.click(screen.getByLabelText('Week'));
  await userEvent.click(screen.getByText('Add a goal for the week'));
  await userEvent.type(screen.getByLabelText('Goal'), 'Read a lot');
  await userEvent.selectOptions(screen.getByLabelText('Count it with a habit'), 'Read');
  await userEvent.clear(screen.getByLabelText('How many days?'));
  await userEvent.type(screen.getByLabelText('How many days?'), '4');
  await userEvent.click(screen.getByRole('button', { name: 'Add goal' }));
  expect(await screen.findByText('0 of 4 days')).toBeVisible();
  expect(sent('POST /goals')).toEqual([{ title: 'Read a lot', category: 'Personal', habitId: 1, targetDays: 4, period: 'week', date: DAY }]);
});
test('an unfinished goal from last month can be brought along', async () => {
  const old = { ...GOAL, title: 'Paint', start: '2027-05-01', end: '2027-05-31', nextEnd: '2027-06-30' };
  days.goals = [old];
  answers['POST /goals/5/carry'] = [201, { goal: { ...GOAL, id: 6, title: 'Paint' } }];
  await open();
  await userEvent.click(screen.getByRole('button', { name: 'Bring Paint to this month' }));
  expect(await screen.findByLabelText('Paint')).not.toBeChecked();
  expect(screen.queryByText(/Still open/)).toBeNull();
});
test('writing makes a diary page for the day', async () => {
  answers['GET /pages'] = [200, { pages: [] }];
  answers['POST /journals/3/pages'] = [201, { page: { id: 40 } }];
  answers['GET /pages/40'] = [404, { error: 'Not here.' }];
  await open();
  await userEvent.click(screen.getByText('Write about today'));
  await waitFor(() => expect(window.location.hash).toBe('#/page/40'));
  const [page] = sent('POST /journals/3/pages');
  expect(page).toMatchObject({ type: 'diary', title: 'Dear diary', month: 6, date: '2027-06-04' });
  expect(page.content.sections[0].content.prompt).toMatch(/\?$/);
});
test('a day shows what is already written, and can have another page', async () => {
  answers['GET /pages'] = [200, { pages: [{ id: 41, title: 'Dear diary' }] }];
  answers['POST /journals/3/pages'] = [201, { page: { id: 42 } }];
  answers['GET /pages/42'] = [404, { error: 'Not here.' }];
  await open();
  expect(await screen.findByRole('link', { name: 'Dear diary' })).toHaveAttribute('href', '#/page/41');
  await userEvent.click(screen.getByText('Write another page'));
  await waitFor(() => expect(sent('POST /journals/3/pages')[0]?.title).toBe('Dear diary 2'));
});
test('habits can be changed, hidden and deleted only after asking', async () => {
  answers['PATCH /habits/1'] = [200, { habit: READ }];
  answers['DELETE /habits/1'] = [204];
  await open('#/habits');
  await userEvent.click(screen.getByLabelText('Hide Read'));
  await waitFor(() => expect(sent('PATCH /habits/1')).toEqual([{ isArchived: true }]));
  await userEvent.click(screen.getByLabelText('Delete Read'));
  expect(sent('DELETE /habits/1')).toHaveLength(0);
  const ask = screen.getByRole('group', { name: 'Delete Read' });
  expect(ask).toHaveTextContent('every day you logged');
  await userEvent.click(within(ask).getByText('Yes, delete it'));
  await waitFor(() => expect(sent('DELETE /habits/1')).toHaveLength(1));
  await userEvent.click(screen.getByLabelText('Edit Water'));
  expect(screen.queryByLabelText('With a tick')).toBeNull();
  await userEvent.click(screen.getByLabelText('Target: 1 more'));
  expect(screen.getByText('A new target also counts for the days you already logged.')).toBeVisible();
});
