import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { themeStyle } from '../theme/looks.js';
import Toolbox from './Toolbox.jsx';
import { createStarterPage } from './page.js';

beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ space: { used: 1e6, limit: 500 * 1024 * 1024 } }), { status: 200 }))));
afterEach(() => vi.unstubAllGlobals());
const show = () => {
  const onAction = vi.fn();
  render(<Toolbox page={createStarterPage('June')} onAction={onAction} />);
  return onAction;
};
const press = (name) => userEvent.click(screen.getByRole('button', { name }));
const open = (tab) => press(tab);
const last = (onAction) => onAction.mock.lastCall[0];

test('adds a sticker near the middle', async () => {
  const onAction = show();
  await press('Add Blue flower');
  const { decoration } = onAction.mock.calls[0][0];
  expect(decoration).toMatchObject({ kind: 'sticker', asset: 'flower-blue', angle: 0 });
  expect(decoration.x + decoration.width / 2).toBe(400);
});
test('adds tape, a sticky note and a label', async () => {
  const onAction = show();
  await open('Tape');
  await press('Add Blush dots');
  expect(last(onAction).decoration).toMatchObject({ kind: 'tape', asset: 'tape-blush' });
  await open('Notes');
  await press('Add Yellow note');
  expect(last(onAction).decoration).toMatchObject({ kind: 'note', asset: 'note-butter', content: { text: 'New note' } });
  await press('Add Speech bubble');
  expect(last(onAction).decoration).toMatchObject({ kind: 'note', asset: 'bubble' });
  await press('Add label');
  expect(last(onAction).decoration).toMatchObject({ kind: 'label', content: { text: 'New label' } });
});
test('changes paper and its colour', async () => {
  const onAction = show();
  await open('Look');
  expect(screen.getByRole('radio', { name: 'Dotted' })).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Lined' }));
  expect(onAction).toHaveBeenCalledWith({ type: 'page/style', changes: { paper: 'lined' } });
  await userEvent.click(screen.getByRole('radio', { name: 'Mint' }));
  expect(onAction).toHaveBeenCalledWith({ type: 'page/style', changes: { paperColor: '#EEF6F3' } });
});
test('moves a section without dragging', async () => {
  const onAction = show();
  await open('Sections');
  await press('Move Goals up');
  expect(onAction).toHaveBeenCalledWith({ type: 'section/move', id: 'goals', toIndex: 0 });
  expect(screen.getByRole('button', { name: 'Move Habits up' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Move Notes down' })).toBeDisabled();
});
test('renames and resizes a section', async () => {
  const onAction = show();
  await open('Sections');
  const name = screen.getByRole('textbox', { name: 'Name of Goals' });
  await userEvent.clear(name);
  await userEvent.type(name, 'June goals');
  await userEvent.tab();
  expect(onAction).toHaveBeenLastCalledWith({ type: 'section/update', id: 'goals', changes: { title: 'June goals' } });
  await press('Make Goals full width');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'section/update', id: 'goals', changes: { width: 'full' } });
});
test('a section always keeps a name', async () => {
  const onAction = show();
  await open('Sections');
  const name = screen.getByRole('textbox', { name: 'Name of Goals' });
  await userEvent.clear(name);
  await userEvent.tab();
  expect(onAction).not.toHaveBeenCalled();
  expect(name).toHaveValue('Goals');
});
test('adds a section', async () => {
  const onAction = show();
  await open('Sections');
  await press('Add writing');
  expect(last(onAction)).toMatchObject({ type: 'section/add', section: { type: 'writing', content: { text: '' } } });
});
test('asks before removing writing, and not before removing habits', async () => {
  const onAction = show();
  await open('Sections');
  await press('Remove Notes');
  expect(onAction).not.toHaveBeenCalled();
  const dialog = screen.getByRole('dialog', { name: 'Remove Notes and its writing?' });
  expect(within(dialog).getByRole('button', { name: 'Keep' })).toHaveFocus();
  await press('Keep');
  expect(screen.queryByRole('dialog')).toBeNull();
  await press('Remove Habits');
  expect(onAction).toHaveBeenCalledWith({ type: 'section/remove', id: 'habits' });
  await press('Remove Notes');
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
  expect(onAction).toHaveBeenLastCalledWith({ type: 'section/remove', id: 'notes' });
});
test('changes lettering and the colour theme', async () => {
  const onAction = show();
  await open('Look');
  expect(screen.getByRole('radio', { name: 'Bluebell' })).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Rose' }));
  expect(last(onAction)).toEqual({ type: 'page/style', changes: { colours: 'rose' } });
  await userEvent.click(screen.getByRole('radio', { name: 'Chunky' }));
  expect(last(onAction)).toEqual({ type: 'page/style', changes: { titleFont: 'chunky' } });
  await userEvent.click(screen.getByRole('radio', { name: 'Quick pen' }));
  expect(last(onAction)).toEqual({ type: 'page/style', changes: { pageFont: 'quick' } });
});
test('a theme changes paper, lettering and colours together', async () => {
  const onAction = show();
  await open('Look');
  expect(screen.getByRole('radio', { name: 'Pastel bouquet' })).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Night sky' }));
  expect(last(onAction)).toEqual({ type: 'page/style', changes: themeStyle('sky') });
});
test('adds paper scraps, paint, lines and words', async () => {
  const onAction = show();
  await open('Extras');
  for (const name of ['Torn lined paper', 'Blue brush stroke', 'Leafy divider', 'Good day']) {
    await press(`Add ${name}`);
    expect(last(onAction).decoration.kind).toBe('piece');
  }
});
test('says why a photo cannot be added', async () => {
  const onAction = show();
  await open('Photos');
  const file = new File(['x'], 'notes.pdf', { type: 'application/pdf' });
  fireEvent.change(screen.getByLabelText('Choose a photo'), { target: { files: [file] } });
  expect(await screen.findByRole('alert')).toHaveTextContent('This is not a photo.');
  expect(onAction).not.toHaveBeenCalled();
});
test('a heat map can be added, and told what to show', async () => {
  const onAction = vi.fn();
  const page = createStarterPage('June');
  page.sections = [{ id: 'm', type: 'heatmap', title: 'My days', width: 'full', content: { period: 'month', show: 'all' } }];
  render(<Toolbox page={page} habits={[{ id: 7, name: 'Swim' }]} onAction={onAction} />);
  await open('Sections');
  await press('Add heat map');
  expect(last(onAction).section).toMatchObject({ type: 'heatmap', width: 'full', content: { period: 'month', show: 'all' } });
  await userEvent.selectOptions(screen.getByLabelText('My days shows'), 'Swim');
  expect(last(onAction)).toEqual({ type: 'section/update', id: 'm', changes: { content: { period: 'month', show: '7' } } });
  await userEvent.selectOptions(screen.getByLabelText('My days covers'), 'A year');
  expect(last(onAction)).toEqual({ type: 'section/update', id: 'm', changes: { content: { period: 'year', show: 'all' } } });
});
test('a photo goes to private storage, and the page keeps its number', async () => {
  const space = { used: 450 * 1024 * 1024, limit: 500 * 1024 * 1024 };
  fetch.mockImplementation(async (url, { method }) => new Response(JSON.stringify(method === 'POST' ? { photo: { id: 12, width: 2000, height: 1000 }, space } : { space: { ...space, used: 0 } }), { status: 200 }));
  const onAction = show();
  await open('Photos');
  expect(await screen.findByText('0 of 500 MB used')).toBeVisible();
  const file = new File(['x'], 'IMG_1.HEIC', { type: '' }); // some computers give this kind no type
  fireEvent.change(screen.getByLabelText('Choose a photo'), { target: { files: [file] } });
  expect(await screen.findByText(/nearly full/)).toBeVisible();
  expect(last(onAction).decoration).toMatchObject({ kind: 'photo', width: 240, height: 154, content: { photoId: 12, text: '' } });
  expect(fetch.mock.lastCall).toEqual(['/api/photos', expect.objectContaining({ method: 'POST', body: file })]);
});
test('stickers can be found by name, kind or another word', async () => {
  show();
  const found = () => screen.getAllByRole('button', { name: /^Add [A-Z]/ }).map((b) => b.getAttribute('aria-label'));
  const search = screen.getByLabelText('Search stickers');
  await userEvent.type(search, 'Coff');
  expect(found()).toEqual(['Add Cup', 'Add Iced drink']);
  await userEvent.clear(search);
  await userEvent.type(search, 'pink flower');
  expect(found()).toEqual(['Add Blush flower', 'Add Blush daisy', 'Add Blush tulip']);
  await userEvent.clear(search);
  await userEvent.type(search, 'zebra');
  expect(screen.getByText(/Nothing called "zebra"/)).toBeVisible();
});
test('a habits section can show only some habits', async () => {
  const onAction = vi.fn();
  const page = createStarterPage('June');
  page.sections = [{ id: 'h', type: 'habits', title: 'Habits', width: 'full', content: { habitIds: [] } }];
  const habits = [{ id: 1, name: 'Read' }, { id: 2, name: 'Water' }, { id: 3, name: 'Old', isArchived: true }];
  const { rerender } = render(<Toolbox page={page} habits={habits} onAction={onAction} />);
  await open('Sections');
  await userEvent.click(screen.getByText('Shows all habits'));
  expect(screen.queryByLabelText('Old')).toBeNull();
  await userEvent.click(screen.getByLabelText('Water'));
  expect(last(onAction)).toEqual({ type: 'section/update', id: 'h', changes: { content: { habitIds: ['1'] } } });
  rerender(<Toolbox page={{ ...page, sections: [{ ...page.sections[0], content: { habitIds: ['1'] } }] }} habits={habits} onAction={onAction} />);
  expect(screen.getByText('Shows 1 of 2 habits')).toBeVisible();
  expect(screen.getByLabelText('Read')).toBeDisabled(); // a section always shows something
  await userEvent.click(screen.getByLabelText('Water'));
  expect(last(onAction).changes.content.habitIds).toEqual([]); // all again, and new habits join by themselves
});
test('a question can be added to writing', async () => {
  const onAction = show();
  await open('Sections');
  await press('Add a question to Notes');
  expect(last(onAction).changes.content).toEqual({ text: 'Slow morning, good coffee, finished chapter six.', prompt: expect.stringMatching(/\?$/) });
});
