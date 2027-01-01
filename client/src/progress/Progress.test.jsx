import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Journals from '../journals/Journals.jsx';

const DAY = '2027-06-04';
const J = { id: 3, name: 'My 2027', year: 2027, cover: 'sea', theme: 'sea', isArchived: false, pageCount: 0 };
const READ = { id: 1, name: 'Read', color: 'lilac', type: 'check', unit: null, direction: null, target: null, suggestions: true, startDate: '2027-01-01', archivedOn: null, isArchived: false, previous: null };
const WATER = { ...READ, id: 2, name: 'Water', color: 'teal', type: 'amount', unit: 'glasses', direction: 'up', target: 8 };
const on = (value = 1, note = '') => ({ value, note });
let calls;
let days;
let daysStatus;
beforeEach(() => {
  calls = [];
  daysStatus = 200;
  days = {
    habits: [READ, WATER],
    entries: { 1: { '2027-06-02': on(1, 'chapter six'), '2027-05-10': on(), '2027-05-11': on(), '2027-04-02': on() }, 2: { '2027-06-02': on(6), '2027-06-03': on(9), '2027-05-10': on(8) } },
    moods: { '2027-06-02': { mood: 'good', note: 'sunny' } },
    goals: [{ id: 5, title: 'Finish a book', category: 'Hobby', period: 'month', start: '2027-05-01', end: '2027-05-31', nextEnd: '2027-06-30', habitId: null, targetDays: null, doneDays: null, isDone: true, isCarried: false }],
  };
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    const key = `${method} ${url.replace('/api', '').split('?')[0]}`;
    calls.push([key, body && JSON.parse(body)]);
    const [status, json] = { 'GET /journals': [200, { journals: [J] }], 'GET /days': [daysStatus, daysStatus === 200 ? days : { error: 'Habitat is resting.' }], 'PATCH /me': [200, { user: { recapsSeen: DAY } }] }[key] ?? [200, { goals: [] }];
    return new Response(JSON.stringify(json), { status });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); window.history.replaceState(null, '', '/'); });
const open = async (hash = '#/progress', props = {}) => {
  window.history.replaceState(null, '', hash);
  render(<Journals userId={1} today={DAY} recapsSeen={DAY} {...props} />);
  await screen.findByRole('heading', { level: 1 });
};
const show = (name) => userEvent.selectOptions(screen.getByLabelText('Show'), name);
const day = (name) => screen.getByRole('button', { name: new RegExp(`^${name}:`) });

test('progress opens on this month, with every day said in words', async () => {
  await open();
  expect(screen.getByRole('heading', { name: 'June 2027' })).toBeVisible();
  expect(day('2 June')).toHaveAccessibleName('2 June: 1 of 2 habits done');
  expect(day('2 June')).toHaveAttribute('data-level', '2');
  expect(screen.queryByRole('button', { name: /^5 June/ })).toBeNull(); // still to come
  expect(screen.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page');
});
test('opening a day tells what happened and leads to it', async () => {
  await open();
  await userEvent.click(day('2 June'));
  const details = within(screen.getByRole('region', { name: 'Wednesday 2 June' }));
  for (const text of ['Good', 'sunny', 'Read', 'chapter six', '6 glasses']) expect(details.getByText(text)).toBeVisible();
  expect(details.getByRole('link', { name: 'Open this day' })).toHaveAttribute('href', '#/day/2027-06-02');
  await userEvent.click(day('1 June'));
  expect(screen.getByText('Nothing logged on this day.')).toBeVisible();
});
test('one habit or mood can be shown alone', async () => {
  await open();
  await show('Water');
  expect(day('3 June')).toHaveAccessibleName('3 June: 9 glasses');
  expect(day('3 June')).toHaveAttribute('data-level', '3');
  expect(screen.getByRole('img', { name: /Water, June 2027. Best day: 3 June, 9 glasses. Target: 8 glasses/ })).toBeVisible();
  await show('Mood');
  expect(day('2 June')).toHaveAccessibleName('2 June: Good');
});
test('the week shows each habit across seven days', async () => {
  await open('#/progress/week/2027-06-02');
  expect(screen.getByRole('heading', { name: '31 May to 6 June' })).toBeVisible();
  const rows = screen.getAllByRole('row');
  expect(rows).toHaveLength(4); // days, two habits and mood
  expect(within(rows[2]).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Nothing logged', 'Nothing logged', '6 glasses', '9 glasses', 'Nothing logged', '', '']);
});
test('the year has a place for every day, and arrow keys walk through them', async () => {
  await open('#/progress/year');
  expect(screen.getAllByRole('button', { name: /: \d of \d habits done$/ })).toHaveLength(155); // 1 January to 4 June
  const today = day('4 June');
  expect(screen.getAllByRole('button', { name: /habits done$/ }).filter((b) => b.tabIndex === 0)).toEqual([today]);
  today.focus();
  await userEvent.keyboard('{ArrowLeft}');
  expect(day('3 June')).toHaveFocus();
  await userEvent.keyboard('{ArrowUp}');
  expect(day('3 May')).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  expect(day('3 June')).toHaveFocus(); // July is still to come
});
test('a finished month looks back kindly, and can be found again later', async () => {
  await open();
  await userEvent.click(screen.getByRole('link', { name: /May 2027/ }));
  expect(await screen.findByRole('heading', { name: 'May 2027' })).toBeVisible();
  const recap = within(screen.getByRole('region', { name: 'Looking back' }));
  expect(recap.getByText(/You logged a habit on/)).toHaveTextContent('You logged a habit on 2 of 31 days.');
  expect(recap.getByText("That's 1 day more than in April.")).toBeVisible();
  expect(recap.getByText('Monday 10 May')).toBeVisible();
  expect(recap.getByText('Finish a book')).toBeVisible();
  await userEvent.click(screen.getByRole('link', { name: 'This month' }));
  expect(await screen.findByRole('region', { name: 'So far' })).toBeVisible();
});
test('a future or broken address shows the current month', async () => {
  await open('#/progress/month/2031-01-01');
  expect(screen.getByRole('heading', { name: 'June 2027' })).toBeVisible();
  expect(screen.queryByRole('link', { name: /July/ })).toBeNull();
});
test('days that could not be loaded are not shown as empty', async () => {
  await open();
  daysStatus = 503;
  window.location.hash = '#/progress/year/2025-01-01';
  expect(await screen.findByText('Habitat is resting.')).toBeVisible();
  expect(screen.queryByRole('button', { name: /habits done$/ })).toBeNull();
  daysStatus = 200;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(screen.getAllByRole('button', { name: /^\d+ \w+: / })).toHaveLength(365));
});
test('without habits there is a way to start', async () => {
  days = { habits: [], entries: {}, moods: {}, goals: [] };
  await open();
  expect(screen.getByRole('link', { name: 'Choose your first habit' })).toHaveAttribute('href', '#/habits');
});

test('Today offers a finished month once', async () => {
  const onUser = vi.fn();
  await open('#/', { recapsSeen: '2027-05-15', onUser });
  const card = within(await screen.findByRole('region', { name: 'Ready to look back' }));
  expect(card.getByRole('link', { name: 'May 2027' })).toHaveAttribute('href', '#/progress/month/2027-05-01');
  await userEvent.click(card.getByRole('button', { name: 'Not now' }));
  expect(screen.queryByRole('region', { name: 'Ready to look back' })).toBeNull();
  await waitFor(() => expect(calls.find(([key]) => key === 'PATCH /me')[1]).toEqual({ recapsSeen: DAY }));
});
test('nothing is offered when it was seen already, or when nothing was logged', async () => {
  await open('#/');
  expect(screen.queryByRole('region', { name: 'Ready to look back' })).toBeNull();
});
