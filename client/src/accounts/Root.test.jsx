import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Root from './Root.jsx';

const JOURNALS = [200, { journals: [{ id: 3, name: 'My 2027', year: 2027, cover: 'sky', theme: 'rose', isArchived: false, pageCount: 1 }] }];
const DAYS = [200, { habits: [], entries: {}, moods: {}, goals: [] }];
const MAYA = { id: 1, name: 'Maya', email: 'maya@example.com', emailConfirmed: true, timeZone: 'UTC', weekStart: 'monday', textSize: 'normal', reducedMotion: false };
let calls;
// A pretend server: give it an answer for each "METHOD /path".
function server(answers) {
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    const key = `${method} ${url.replace('/api', '').split('?')[0]}`;
    calls.push([key, body && JSON.parse(body)]);
    const answer = answers[key] ?? (answers['GET /me'] && { 'GET /journals': JOURNALS, 'GET /days': DAYS }[key]);
    if (!answer) throw new TypeError('Failed to fetch');
    const [status, json] = typeof answer === 'function' ? answer() : answer;
    return new Response(json ? JSON.stringify(json) : null, { status });
  }));
}
const sent = (key) => calls.filter(([k]) => k === key).map(([, body]) => body);
const OUT = [401, { error: 'Please log in.' }];
const open = () => render(<StrictMode><Root /></StrictMode>);
const title = (name) => screen.findByRole('heading', { name });

beforeEach(() => window.history.replaceState(null, '', '/'));
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  delete document.documentElement.dataset.textSize;
  delete document.documentElement.dataset.reducedMotion;
});

test('someone logged in sees their journal', async () => {
  server({ 'GET /me': [200, { user: MAYA }] });
  open();
  expect(await screen.findByText('How was today?')).toBeVisible();
  expect(screen.queryByText(/confirm your email/i)).toBeNull();
});

test('signing up sends the details and time zone, then opens the journal', async () => {
  server({ 'GET /me': OUT, 'POST /signup': [201, { user: { ...MAYA, emailConfirmed: false } }], 'POST /email/resend': [204] });
  open();
  await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
  await userEvent.type(screen.getByLabelText('Name'), 'Maya');
  await userEvent.type(screen.getByLabelText('Email'), 'maya@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
  await userEvent.type(screen.getByLabelText('Date of birth'), '2000-05-20');
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));
  expect(await screen.findByText('How was today?')).toBeVisible();
  expect(sent('POST /signup')).toEqual([{
    name: 'Maya', email: 'maya@example.com', password: 'correct horse', birthDate: '2000-05-20',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }]);
  expect(screen.getByText(/confirm your email/i)).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Send the link again' }));
  expect(await screen.findByText(/check your inbox/i)).toBeVisible();
});

test('a problem is shown beside its field, and the other answers stay', async () => {
  server({ 'GET /me': OUT, 'POST /signup': [400, { error: 'Please check the marked fields.', fields: { password: 'Use at least 10 characters.' } }] });
  open();
  await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
  await userEvent.type(screen.getByLabelText('Name'), 'Maya');
  await userEvent.type(screen.getByLabelText('Password'), 'short');
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));
  const password = screen.getByLabelText('Password');
  await waitFor(() => expect(password).toHaveAccessibleDescription('Use at least 10 characters.'));
  expect(password).toBeInvalid();
  expect(password).toHaveFocus();
  expect(screen.getByLabelText('Name')).toHaveValue('Maya');
});

test('a wrong login says so, and a right one opens the journal', async () => {
  let tries = 0;
  server({ 'GET /me': OUT, 'POST /login': () => (tries++ ? [200, { user: MAYA }] : [401, { error: 'That email and password do not match.' }]) });
  open();
  await userEvent.type(await screen.findByLabelText('Email'), 'maya@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'something');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('That email and password do not match.');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByText('How was today?')).toBeVisible();
});

test('the password can be shown', async () => {
  server({ 'GET /me': OUT });
  open();
  const password = await screen.findByLabelText('Password');
  expect(password).toHaveAttribute('type', 'password');
  await userEvent.click(screen.getByLabelText('Show password'));
  expect(password).toHaveAttribute('type', 'text');
});

test('asking for a reset never says whether the account exists', async () => {
  server({ 'GET /me': OUT, 'POST /password/forgot': [204] });
  open();
  await userEvent.click(await screen.findByRole('button', { name: 'Forgot your password?' }));
  await userEvent.type(screen.getByLabelText('Email'), 'who@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Email me a link' }));
  expect(await screen.findByText(/if who@example.com has an account/i)).toBeVisible();
});

test('a reset link opens the new password screen and leaves the address bar clean', async () => {
  window.history.replaceState(null, '', '/#reset?token=abc');
  server({ 'GET /me': OUT, 'POST /password/reset': [204] });
  open();
  expect(await title('Choose a new password')).toBeVisible();
  expect(window.location.hash).toBe('');
  await userEvent.type(screen.getByLabelText('New password'), 'a brand new one');
  await userEvent.click(screen.getByRole('button', { name: 'Save password' }));
  expect(await title('Welcome back')).toBeVisible();
  expect(screen.getByText('Your password is changed. Log in with the new one.')).toBeVisible();
  expect(sent('POST /password/reset')).toEqual([{ token: 'abc', password: 'a brand new one' }]);
});

test('a confirmation link is used exactly once and the reminder goes away', async () => {
  window.history.replaceState(null, '', '/#confirm?token=abc');
  let confirmed = false;
  server({
    'GET /me': () => [200, { user: { ...MAYA, emailConfirmed: confirmed } }],
    'POST /email/confirm': () => { confirmed = true; return [204]; },
  });
  open();
  expect(await screen.findByText('Your email is confirmed. Thank you!')).toBeVisible();
  expect(await screen.findByText('How was today?')).toBeVisible();
  expect(screen.queryByText(/please confirm your email/i)).toBeNull();
  expect(sent('POST /email/confirm')).toEqual([{ token: 'abc' }]);
});

test('when the server cannot be reached it says so and can try again', async () => {
  server({});
  open();
  expect(await screen.findByRole('alert')).toHaveTextContent("We can't reach Habitat right now.");
  server({ 'GET /me': [200, { user: MAYA }] });
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('How was today?')).toBeVisible();
});

test('the account screen saves settings and logs out', async () => {
  server({
    'GET /me': [200, { user: MAYA }],
    'PATCH /me': [200, { user: { ...MAYA, name: 'May', reducedMotion: true } }],
    'POST /logout': [204],
  });
  open();
  await title('How was today?');
  await userEvent.click(screen.getByRole('button', { name: 'Account' }));
  const name = screen.getByLabelText('Name');
  expect(screen.getByText('maya@example.com')).toBeVisible();
  await userEvent.clear(name);
  await userEvent.type(name, 'May');
  await userEvent.selectOptions(screen.getByLabelText('First day of the week'), 'Sunday');
  await userEvent.click(screen.getByLabelText('Less movement'));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Your changes are saved.')).toBeVisible();
  expect(sent('PATCH /me')).toEqual([{ name: 'May', timeZone: 'UTC', weekStart: 'sunday', textSize: 'normal', reducedMotion: true }]);
  expect(document.documentElement.dataset.reducedMotion).toBe('true');
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect(await title('Welcome back')).toBeVisible();
  expect(screen.queryByText('How was today?')).toBeNull();
});

test('logging out everywhere uses the right request', async () => {
  server({ 'GET /me': [200, { user: MAYA }], 'POST /logout-all': [204] });
  open();
  await title('How was today?');
  await userEvent.click(screen.getByRole('button', { name: 'Account' }));
  await userEvent.click(screen.getByRole('button', { name: 'Log out on all devices' }));
  expect(await title('Welcome back')).toBeVisible();
  expect(sent('POST /logout-all')).toHaveLength(1);
});

const LOCKED = { ...MAYA, hasPin: true, isLocked: true };
const OPENED = { ...MAYA, hasPin: true, isLocked: false };
const unlockWith = async (label, value) => {
  await userEvent.type(await screen.findByLabelText(label), value);
  await userEvent.click(screen.getByRole('button', { name: 'Open my journal' }));
};

test('opening Habitat again asks for the PIN, and shows nothing before it', async () => {
  server({ 'GET /me': [200, { user: { ...OPENED } }], 'POST /lock': [204], 'POST /unlock': [200, { user: OPENED }], 'POST /active': [204] });
  open();
  expect(await title('Welcome back, Maya')).toBeVisible();
  expect(sent('POST /lock')).not.toHaveLength(0);
  expect(sent('GET /journals')).toHaveLength(0);
  await unlockWith('PIN', '2580');
  expect(await screen.findByText('How was today?')).toBeVisible();
  expect(sent('POST /unlock')).toEqual([{ pin: '2580' }]);
});
test('refreshing the same tab does not lock it', async () => {
  sessionStorage.setItem('habitat:open', '1');
  server({ 'GET /me': [200, { user: OPENED }], 'POST /active': [204] });
  open();
  expect(await screen.findByText('How was today?')).toBeVisible();
});
test('a wrong PIN says how many tries are left, and after five the password is needed', async () => {
  const answers = [[403, { error: 'That PIN is not right. You have 1 more try.', triesLeft: 1 }], [403, { error: 'x', triesLeft: 0 }], [200, { user: OPENED }]];
  server({ 'GET /me': [200, { user: LOCKED }], 'POST /unlock': () => answers.shift(), 'POST /active': [204] });
  open();
  await unlockWith('PIN', '1111');
  expect(await screen.findByRole('alert')).toHaveTextContent('1 more try');
  await userEvent.click(screen.getByRole('button', { name: 'Open my journal' }));
  expect(await screen.findByText(/five wrong tries/)).toBeVisible();
  await unlockWith('Password', 'correct horse');
  expect(await screen.findByText('How was today?')).toBeVisible();
});
test('five quiet minutes lock it, and a tap in between does not', async () => {
  sessionStorage.setItem('habitat:open', '1');
  server({ 'GET /me': [200, { user: OPENED }], 'POST /active': [204], 'POST /lock': [204] });
  open();
  await screen.findByText('How was today?');
  const real = Date.now();
  const clock = vi.spyOn(Date, 'now');
  const passed = (minutes) => clock.mockReturnValue(real + minutes * 60_000);
  passed(4);
  fireEvent.pointerDown(document.body);
  passed(8);
  act(() => { window.dispatchEvent(new Event('focus')); });
  expect(screen.getByText('How was today?')).toBeVisible();
  passed(9.1);
  fireEvent.pointerDown(document.body); // the first tap after a long sleep must not keep it open
  expect(await title('Welcome back, Maya')).toBeVisible();
  expect(screen.queryByText('How was today?')).toBeNull();
  await waitFor(() => expect(sent('POST /lock')).toHaveLength(1));
  clock.mockRestore();
});
test('when the server says it is locked, the lock appears', async () => {
  sessionStorage.setItem('habitat:open', '1');
  server({ 'GET /me': [200, { user: OPENED }], 'POST /active': [204], 'GET /journals': [423, { error: 'Habitat is locked.' }] });
  open();
  expect(await title('Welcome back, Maya')).toBeVisible();
});
test('a PIN is set with the password', async () => {
  server({ 'GET /me': [200, { user: MAYA }], 'PUT /me/pin': [200, { user: OPENED }], 'POST /active': [204] });
  open();
  await screen.findByText('How was today?');
  await userEvent.click(screen.getByRole('button', { name: 'Account' }));
  await userEvent.click(screen.getByRole('button', { name: 'Set a PIN' }));
  await userEvent.type(screen.getByLabelText('New PIN'), '2580');
  await userEvent.type(screen.getByLabelText('Your password'), 'correct horse');
  await userEvent.click(screen.getByRole('button', { name: 'Save PIN' }));
  expect(await screen.findByText('Your PIN is saved.')).toBeVisible();
  expect(sent('PUT /me/pin')).toEqual([{ pin: '2580', password: 'correct horse' }]);
  expect(screen.getByRole('button', { name: 'Lock now' })).toBeVisible();
});
test('deleting the account offers a download first, asks for the password, and clears this device', async () => {
  localStorage.setItem('habitat:draft:1:7', 'x');
  localStorage.setItem('habitat:draft:12:7', 'someone else');
  server({ 'GET /me': [200, { user: MAYA }], 'DELETE /me': [204] });
  open();
  await screen.findByText('How was today?');
  await userEvent.click(screen.getByRole('button', { name: 'Account' }));
  await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
  for (const link of screen.getAllByRole('link', { name: 'Download everything' })) expect(link).toHaveAttribute('href', '/api/export');
  expect(screen.getByRole('button', { name: 'Keep my account' })).toHaveFocus();
  expect(sent('DELETE /me')).toHaveLength(0);
  await userEvent.type(screen.getByLabelText('Your password'), 'correct horse');
  await userEvent.click(screen.getByRole('button', { name: 'Delete everything' }));
  expect(await screen.findByText('Your account and everything in it are deleted.')).toBeVisible();
  await waitFor(() => expect(localStorage.getItem('habitat:draft:1:7')).toBeNull());
  expect(localStorage.getItem('habitat:draft:12:7')).toBe('someone else');
});
test('a chosen text size is used', async () => {
  server({ 'GET /me': [200, { user: { ...MAYA, textSize: 'larger' } }] });
  open();
  await screen.findByText('How was today?');
  expect(document.documentElement.dataset.textSize).toBe('larger');
});
