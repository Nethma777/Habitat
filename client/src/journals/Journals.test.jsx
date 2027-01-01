import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { COVERS as SERVER_COVERS, THEMES as SERVER_THEMES } from '../../../server/src/journals/fields.js';
import { SCENES } from '../art/scenes.jsx';
import { createStarterPage } from '../editor/page.js';
import { isPage } from '../editor/storage.js';
import { toServer } from '../editor/usePageSave.js';
import { writeIn } from '../test-app.jsx';
import Journals from './Journals.jsx';
import { COLOUR_THEMES, THEMES } from '../theme/looks.js';
import JournalCover from './JournalCover.jsx';
import { PAGE_TYPES } from './templates.js';

const J = { id: 3, name: 'My 2027', year: 2027, cover: 'bouquet', theme: 'forest', isArchived: false, pageCount: 3 };
const P = (id, title, month, more) => ({ id, journalId: 3, type: 'blank', title, month, version: 1, ...more });
const PAGES = [P(10, 'Ideas', null), P(11, 'January', 1), P(12, 'Goals', 1)];
const fullPage = (id) => ({ page: { ...P(id, 'January', 1), ...toServer(createStarterPage('January')) } });
let calls;
function server(answers = {}) {
  calls = [];
  const all = {
    'GET /journals': [200, { journals: [J] }],
    'GET /journals/3': [200, { journal: J, pages: PAGES, bin: [] }],
    'GET /days': [200, { habits: [], entries: {}, moods: {}, goals: [] }],
    'GET /pages/11': [200, fullPage(11)],
    'GET /pages/12': [200, fullPage(12)],
    'PUT /pages/11': [200, { version: 2 }],
    ...answers,
  };
  vi.stubGlobal('fetch', vi.fn(async (url, { method, body }) => {
    const key = `${method} ${url.replace('/api', '').split('?')[0]}`;
    calls.push([key, body && JSON.parse(body)]);
    const answer = all[key] ?? [204];
    const [status, json] = typeof answer === 'function' ? answer() : answer;
    return new Response(json ? JSON.stringify(json) : null, { status });
  }));
}
const sent = (key) => calls.filter(([k]) => k === key).map(([, body]) => body);
const open = (hash = '#/journals') => {
  window.history.replaceState(null, '', hash);
  return render(<Journals userId={1} today="2027-06-04" />);
};
const heading = (name) => screen.findByRole('heading', { name });
beforeEach(() => server());
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); window.history.replaceState(null, '', '/'); });

test('every theme has a cover, page art and valid new pages, and the server accepts it', () => {
  expect(Object.keys(SCENES).sort()).toEqual(Object.keys(THEMES).sort());
  expect([...SERVER_COVERS].sort()).toEqual(Object.keys(THEMES).sort());
  expect([...SERVER_THEMES].sort()).toEqual([...Object.keys(THEMES), ...Object.keys(COLOUR_THEMES)].sort());
  for (const theme of SERVER_THEMES) {
    for (const type of Object.values(PAGE_TYPES)) {
      const page = type.create({ journal: { ...J, theme }, title: 'June', day: '2027-06-04' });
      expect(isPage(page)).toBe(true);
      expect(new Set(page.decorations.map((d) => d.id)).size).toBe(page.decorations.length);
    }
  }
  for (const [id, { Cover, Top, Bottom }] of Object.entries(SCENES)) {
    const { container, unmount } = render(<><JournalCover journal={{ ...J, cover: id }} /><Cover /><Top />{Bottom && <Bottom />}</>);
    expect(container.innerHTML, id).not.toMatch(/NaN|undefined/);
    expect(container).toHaveTextContent('My 2027');
    unmount();
  }
});

test('a cover shows the year once, even when it is part of the name', () => {
  const { rerender } = render(<JournalCover journal={J} />);
  expect(screen.getAllByText(/2027/)).toHaveLength(1);
  rerender(<JournalCover journal={{ ...J, name: 'Diary' }} />);
  expect(screen.getByText('2027')).toBeVisible();
});

test('a new person makes their first journal and it opens', async () => {
  server({ 'GET /journals': [200, { journals: [] }], 'POST /journals': [201, { journal: J }] });
  open();
  expect(await heading('Start your first journal')).toBeVisible();
  await userEvent.type(screen.getByLabelText('Name'), 'My 2027');
  await userEvent.click(screen.getByLabelText('Wildflower meadow'));
  await userEvent.click(screen.getByRole('button', { name: 'Create journal' }));
  expect(await heading('My 2027')).toBeVisible();
  expect(sent('POST /journals')).toEqual([{ name: 'My 2027', year: 2027, cover: 'meadow', theme: 'meadow' }]);
  expect(window.location.hash).toBe('#/journal/3');
});

test('contents groups pages by month and opens one', async () => {
  open();
  await userEvent.click(await screen.findByRole('link', { name: /My 2027/ }));
  const january = await screen.findByRole('region', { name: 'January' });
  expect(within(january).getAllByRole('link').map((a) => a.textContent)).toEqual(['January', 'Goals']);
  expect(within(screen.getByRole('region', { name: 'General' })).getByRole('link', { name: 'Ideas' })).toBeVisible();
  await userEvent.click(within(january).getByRole('link', { name: 'January' }));
  expect(await screen.findByText('Decorate')).toBeVisible();
});

test('next and previous turn the page, and words just typed are not lost', async () => {
  open('#/page/11');
  const notes = await screen.findByRole('textbox', { name: 'Notes' });
  expect(await screen.findByRole('link', { name: 'Previous page: Ideas' })).toHaveAttribute('href', '#/page/10');
  writeIn(notes, 'half a thou');
  await userEvent.click(screen.getByRole('link', { name: 'Next page: Goals' }));
  await waitFor(() => expect(sent('GET /pages/12')).toHaveLength(1));
  await waitFor(() => expect(JSON.stringify(sent('PUT /pages/11'))).toContain('half a thou'));
  expect(await screen.findByRole('link', { name: 'Previous page: January' })).toBeVisible();
  expect(screen.queryByRole('link', { name: /Next page/ })).toBeNull();
});

test('a page is added from the gallery in the journal colours and opens', async () => {
  server({ 'POST /journals/3/pages': [201, { page: P(11, 'June', 6) }] });
  open('#/journal/3');
  await userEvent.click(await screen.findByRole('button', { name: 'Add a page' }));
  expect(screen.getByLabelText('Put it in')).toHaveValue('6');
  await userEvent.click(screen.getByText('Month', { selector: 'strong' }));
  expect(await screen.findByText('Decorate')).toBeVisible();
  const [page] = sent('POST /journals/3/pages');
  expect(page).toMatchObject({ type: 'month', title: 'June', month: 6 });
  expect(page.content.style.colours).toBe('forest');
  expect(page.content.sections.find((s) => s.type === 'goals').content.items).toEqual([]);
});

test('a diary page from the gallery gets a day, and the day can be changed on the page', async () => {
  const diary = { ...fullPage(11).page, type: 'diary', month: 3, date: '2027-03-01' };
  server({ 'POST /journals/3/pages': [201, { page: diary }], 'GET /pages/11': [200, { page: diary }], 'PATCH /pages/11': [200, { page: diary }] });
  open('#/journal/3');
  await userEvent.click(await screen.findByRole('button', { name: 'Add a page' }));
  fireEvent.change(screen.getByLabelText('Put it in'), { target: { value: '3' } });
  await userEvent.click(screen.getByText('Diary', { selector: 'strong' }));
  const day = await screen.findByLabelText('Day');
  expect(sent('POST /journals/3/pages')[0]).toMatchObject({ type: 'diary', title: 'Dear diary', month: 3, date: '2027-03-01' });
  expect(screen.getByText('Monday 1 March 2027')).toBeVisible();
  fireEvent.change(day, { target: { value: '0002-03-08' } }); // a year still being typed
  fireEvent.change(day, { target: { value: '2027-03-08' } });
  await waitFor(() => expect(sent('PATCH /pages/11')).toEqual([{ date: '2027-03-08' }]));
  await waitFor(() => expect(sent('GET /pages/11')).toHaveLength(2));
});
test('contents shows the day of a diary page, and Organize does not offer another month', async () => {
  server({ 'GET /journals/3': [200, { journal: J, pages: [P(20, 'Dear diary', 6, { type: 'diary', date: '2027-06-04' }), P(21, '5 June', 6, { type: 'diary', date: '2027-06-05' })], bin: [] }] });
  open('#/journal/3');
  expect((await screen.findAllByRole('link', { name: /June|diary/ })).map((a) => a.textContent)).toEqual(['4 June Dear diary', '5 June']);
  await userEvent.click(screen.getByText('Organize'));
  expect(screen.queryByLabelText('Place of Dear diary')).toBeNull();
});

test('pages can be renamed, moved, copied and removed', async () => {
  server({
    'GET /journals/3': () => {
      const title = sent('PATCH /pages/10').find((change) => change.title)?.title ?? 'Ideas';
      return [200, { journal: J, pages: [{ ...PAGES[0], title }, PAGES[1], PAGES[2]], bin: [] }];
    },
  });
  open('#/journal/3');
  expect(await heading('My 2027')).toBeVisible();
  expect(screen.queryByLabelText('Name of January')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Organize' }));
  const name = screen.getByLabelText('Name of Ideas');
  await userEvent.clear(name);
  await userEvent.type(name, 'Dreams{Enter}');
  await userEvent.selectOptions(await screen.findByLabelText('Place of Dreams'), '5');
  expect(screen.getByLabelText('Move January up')).toBeDisabled();
  await userEvent.click(screen.getByLabelText('Move January down'));
  await userEvent.click(screen.getByLabelText('Copy January'));
  await userEvent.click(screen.getByLabelText('Move January to the bin'));
  expect(sent('PATCH /pages/10')).toEqual([{ title: 'Dreams' }, { month: 5 }]);
  expect(sent('PATCH /pages/11')).toEqual([{ position: 1 }]);
  expect(sent('POST /pages/11/copy')).toHaveLength(1);
  expect(sent('POST /pages/11/remove')).toHaveLength(1);
});

test('a page can move to another journal', async () => {
  server({ 'GET /journals': [200, { journals: [J, { ...J, id: 4, name: 'Travel' }] }] });
  open('#/journal/3');
  await userEvent.click(await screen.findByRole('button', { name: 'Organize' }));
  await userEvent.selectOptions(await screen.findByLabelText('Journal of Ideas'), 'Travel');
  expect(sent('PATCH /pages/10')).toEqual([{ journalId: 4 }]);
});

test('the bin restores a page, and asks before deleting for good', async () => {
  server({ 'GET /journals/3': [200, { journal: J, pages: [], bin: [P(20, 'Old', 2, { daysLeft: 12 })] }] });
  open('#/journal/3');
  await userEvent.click(await screen.findByText('Bin (1)'));
  expect(screen.getByText('12 days left')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Restore Old' }));
  expect(sent('POST /pages/20/restore')).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'Delete Old for good' }));
  expect(sent('DELETE /pages/20')).toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }));
  expect(sent('DELETE /pages/20')).toHaveLength(1);
});

test('a journal can be changed, and asks before it is deleted', async () => {
  server({ 'PATCH /journals/3': [200, { journal: J }] });
  open('#/journal/3');
  await userEvent.click(await screen.findByRole('button', { name: 'Journal settings' }));
  await userEvent.click(screen.getByLabelText('Night sky'));
  await userEvent.selectOptions(screen.getByLabelText('Pages inside'), 'Old library');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(sent('PATCH /journals/3')).toEqual([{ name: 'My 2027', year: 2027, cover: 'sky', theme: 'library' }]));
  await userEvent.click(await screen.findByRole('button', { name: 'Journal settings' }));
  await userEvent.click(screen.getByRole('button', { name: 'Delete journal' }));
  expect(screen.getByText(/all 3 of its pages/)).toBeVisible();
  expect(sent('DELETE /journals/3')).toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }));
  expect(await heading('Your journals')).toBeVisible();
  expect(sent('DELETE /journals/3')).toHaveLength(1);
});

test('the page made before accounts can be brought in, once', async () => {
  const old = createStarterPage('My old page');
  localStorage.setItem('habitat:trial:page', JSON.stringify(old));
  server({ 'POST /journals/3/pages': [201, { page: P(11, 'My old page', null) }] });
  const view = open('#/journal/3');
  await userEvent.click(await screen.findByRole('button', { name: 'Add it to this journal' }));
  expect(await screen.findByText('Decorate')).toBeVisible();
  expect(sent('POST /journals/3/pages')).toEqual([{ type: 'month', month: null, ...toServer(old) }]);
  view.unmount();
  open('#/journal/3');
  expect(await heading('My 2027')).toBeVisible();
  expect(screen.queryByText(/before you had an account/)).toBeNull();
});

test('a missing page explains itself and leads back', async () => {
  server({ 'GET /pages/99': [404, { error: "This page can't be found. It may have been removed." }] });
  open('#/page/99');
  expect(await screen.findByRole('alert')).toHaveTextContent("This page can't be found.");
  expect(screen.getByRole('link', { name: 'Go to your journals' })).toHaveAttribute('href', '#/journals');
});

test('an ended session tells the app', async () => {
  server({ 'GET /journals': [401, { error: 'Please log in.' }] });
  const told = vi.fn();
  window.addEventListener('habitat:logged-out', told);
  open();
  await act(async () => {});
  await waitFor(() => expect(told).toHaveBeenCalled());
  window.removeEventListener('habitat:logged-out', told);
});
