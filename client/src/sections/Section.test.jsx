import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { writeIn } from '../test-app.jsx';
import { PROMPTS } from './prompts.js';
import { MOST_CHARACTERS } from './RichEditor.jsx';
import Section from './Section.jsx';

const tracking = { habits: [{ id: 1, name: 'Read', color: 'lilac', type: 'check' }, { id: 2, name: 'Water', color: 'teal', type: 'amount', unit: 'glasses' }, { id: 3, name: 'Old', color: 'blue', type: 'check', isArchived: true, archivedOn: '2027-01-01' }],
  entries: { 1: { '2027-06-02': { value: 1, note: '' } }, 2: { '2027-06-02': { value: 6, note: '' } } },
  goals: [{ id: 9, title: 'Swim', period: 'month', start: '2027-06-01', end: '2027-06-30', doneDays: null, isDone: false }, { id: 10, title: 'July plan', period: 'month', start: '2027-07-01', end: '2027-07-31', doneDays: null, isDone: false }],
};
const habitsSection = { id: 'h', type: 'habits', title: 'Habits', width: 'full', content: { habitIds: ['1'] } };
const show = (section, props = {}) =>
  render(<Section section={section} tracking={tracking} today="2027-06-04" onToggle={() => {}} onChange={() => {}} {...props} />);

test('a habit day is a labelled toggle button', async () => {
  const onToggle = vi.fn();
  show(habitsSection, { onToggle });
  expect(screen.getByRole('button', { name: 'Read, 2 June' })).toHaveAttribute('aria-pressed', 'true');
  const day = screen.getByRole('button', { name: 'Read, 3 June' });
  expect(day).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(day);
  expect(onToggle).toHaveBeenCalledWith(tracking.habits[0], '2027-06-03');
  expect(screen.getByRole('button', { name: 'Read, 5 June' })).toBeDisabled();
});
test('ticking a goal changes only that goal', async () => {
  const onChange = vi.fn();
  const items = [{ id: '1', text: 'Call grandma', done: false }, { id: '2', text: 'Read', done: true }];
  show({ id: 'g', type: 'goals', title: 'Goals', width: 'half', content: { items } }, { onChange });
  await userEvent.click(screen.getByRole('checkbox', { name: 'Call grandma' }));
  expect(onChange).toHaveBeenCalledWith({ content: { items: [{ id: '1', text: 'Call grandma', done: true }, items[1]] } });
});
test('a goal can be added', async () => {
  const onChange = vi.fn();
  show({ id: 'g', type: 'goals', title: 'Goals', width: 'half', content: { items: [] } }, { onChange });
  await userEvent.type(screen.getByRole('textbox', { name: 'Add a goal' }), 'Swim{Enter}');
  expect(onChange).toHaveBeenCalledWith({ content: { items: [expect.objectContaining({ text: 'Swim', done: false })] } });
});
const notes = (content) => ({ id: 'n', type: 'writing', title: 'Notes', width: 'half', content });
const box = () => screen.findByRole('textbox', { name: 'Notes' });
const line = (text, ...marks) => ({ type: 'paragraph', content: [{ type: 'text', ...(marks.length && { marks: marks.map((type) => ({ type })) }), text }] });
const docWith = (...content) => ({ type: 'doc', content });

test('writing in any alphabet is one change when the person leaves it', async () => {
  const onChange = vi.fn();
  show(notes({ text: '' }), { onChange });
  const field = await box();
  act(() => field.focus());
  writeIn(field, 'සුභ');
  writeIn(field, ' 🌸');
  expect(onChange).not.toHaveBeenCalled();
  await userEvent.tab();
  expect(onChange.mock.calls).toEqual([[{ content: { doc: docWith(line('සුභ 🌸')) } }]]);
});
test('writing is also kept after a pause, without leaving it', async () => {
  const onChange = vi.fn();
  show(notes({ text: '' }), { onChange });
  writeIn(await box(), 'hi');
  await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
});
test('opening an older page shows its words and changes nothing', async () => {
  const onChange = vi.fn();
  const { container, unmount } = show(notes({ text: 'Slow morning\n\n<b>good</b> coffee' }), { onChange });
  const field = await box();
  expect([...field.querySelectorAll('p')].map((p) => p.textContent)).toEqual(['Slow morning', '', '<b>good</b> coffee']);
  expect(container.querySelector('b')).toBeNull();
  unmount();
  expect(onChange).not.toHaveBeenCalled();
});
test('the tools make words bold, lines into headings and lists', async () => {
  const onChange = vi.fn();
  show(notes({ doc: docWith(line('buy flowers')) }), { onChange });
  const field = await box();
  act(() => { field.editor.commands.selectAll(); });
  await userEvent.click(screen.getByRole('button', { name: 'Bold' }));
  expect(field.querySelector('strong')).toHaveTextContent('buy flowers');
  expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(screen.getByRole('button', { name: 'List' }));
  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith({ content: { doc: docWith({ type: 'bulletList', content: [{ type: 'listItem', content: [line('buy flowers', 'bold')] }] }) } }));
});
test('pasted web code loses everything but its words and simple shapes', async () => {
  show(notes({ text: '' }));
  const field = await box();
  writeIn(field, '<h3>Hi</h3><p><a href="javascript:alert(1)" onclick="x()">link</a><img src="https://example.com/a.png"><script>bad()</script></p>');
  expect(field.querySelector('a, img:not(.ProseMirror-separator), script')).toBeNull();
  expect(field).toHaveTextContent('Hi');
  expect(field).toHaveTextContent('link');
});
test('an undo from outside replaces the writing', async () => {
  const props = { tracking, today: '2027-06-04', onToggle: () => {}, onChange: () => {} };
  const { rerender } = render(<Section section={notes({ doc: docWith(line('new')) })} {...props} />);
  const field = await box();
  rerender(<Section section={notes({ doc: docWith(line('old')) })} {...props} />);
  expect(field).toHaveTextContent('old');
});
test('full writing takes no more, and says so', async () => {
  const onChange = vi.fn();
  show(notes({ doc: docWith(line('a'.repeat(MOST_CHARACTERS))) }), { onChange });
  const field = await box();
  writeIn(field, 'b');
  expect(field.textContent).toHaveLength(MOST_CHARACTERS);
  expect(await screen.findByRole('alert')).toHaveTextContent('full at 50,000 characters');
  expect(onChange).not.toHaveBeenCalled();
});
test('a question can be changed, skipped and removed without losing the writing', async () => {
  const onChange = vi.fn();
  const doc = docWith(line('words'));
  show(notes({ doc, prompt: PROMPTS[0] }), { onChange });
  await userEvent.click(screen.getByRole('button', { name: 'Another question' }));
  expect(onChange).toHaveBeenLastCalledWith({ content: { doc, prompt: PROMPTS[1] } });
  const question = screen.getByRole('textbox', { name: 'Question' });
  await userEvent.clear(question);
  await userEvent.type(question, 'How was the sea?');
  await userEvent.tab();
  expect(onChange).toHaveBeenLastCalledWith({ content: { doc, prompt: 'How was the sea?' } });
  await userEvent.click(screen.getByRole('button', { name: 'Remove question' }));
  expect(onChange).toHaveBeenLastCalledWith({ content: { doc } });
});
test('without a choice every habit is shown, except hidden ones', () => {
  show({ ...habitsSection, content: { habitIds: ['exercise'] } });
  expect(screen.getAllByRole('group').map((row) => row.getAttribute('aria-label'))).toEqual(['Read', 'Water']);
  expect(screen.getByRole('button', { name: 'Water, 2 June: 6 glasses' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Water, 3 June: nothing logged' })).toBeEnabled();
});
test("a month page shows that month's goals beside its own list, and adds to them", async () => {
  const addGoal = vi.fn(async () => {});
  const changeGoal = vi.fn(async () => {});
  const items = [{ id: '1', text: 'Call grandma', done: false }];
  show({ id: 'g', type: 'goals', title: 'Goals', width: 'half', content: { items } }, { goalMonth: { start: '2027-06-01', end: '2027-06-30' }, tracking: { ...tracking, addGoal, changeGoal } });
  expect(screen.getAllByRole('checkbox').map((box) => box.parentElement.textContent)).toEqual(['Swim', 'Call grandma']);
  await userEvent.click(screen.getByLabelText('Swim'));
  expect(changeGoal).toHaveBeenCalledWith(9, { isDone: true });
  await userEvent.type(screen.getByLabelText('Add a goal'), 'Paint{Enter}');
  expect(addGoal).toHaveBeenCalledWith({ title: 'Paint', category: 'Personal', period: 'month', date: '2027-06-01', habitId: null, targetDays: null });
  expect(screen.getByLabelText('Add a goal')).toHaveValue('');
});
const MAY = { start: '2027-05-01', end: '2027-05-31' };
test("a month page shows that month's days, a part at a time", async () => {
  const need = vi.fn();
  show(habitsSection, { goalMonth: MAY, tracking: { ...tracking, need } });
  const names = () => screen.getAllByRole('button', { name: /^Read, / }).map((b) => b.getAttribute('aria-label'));
  expect(need).toHaveBeenCalledWith(MAY.start, MAY.end);
  expect(names()).toHaveLength(15);
  expect(names().at(-1)).toBe('Read, 31 May'); // a past month opens at its end
  expect(screen.getByRole('button', { name: 'Later days' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Earlier days' }));
  expect(names()).toHaveLength(16);
  expect(names()[0]).toBe('Read, 1 May');
});
test('this month opens at today', () => {
  show(habitsSection, { goalMonth: { start: '2027-06-01', end: '2027-06-30' } });
  expect(screen.getByRole('button', { name: 'Read, 4 June' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Read, 1 June' })).toBeVisible();
});
test('a heat map on a page follows the month or year of that page', async () => {
  const map = (content, calendar) => show({ id: 'm', type: 'heatmap', title: 'My days', width: 'full', content }, { calendar });
  const first = map({ period: 'month', show: 'all' }, { year: 2027, month: 6 });
  await userEvent.click(screen.getByRole('button', { name: '2 June: 1 of 2 habits done' }));
  expect(screen.getByText(/2 June: 1 of 2 habits done/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Open this day' })).toHaveAttribute('href', '#/day/2027-06-02');
  first.unmount();
  const year = map({ period: 'year', show: '2' }, { year: 2026, month: 3 });
  expect(screen.getAllByRole('button', { name: /Nothing logged$/ })).toHaveLength(365);
  year.unmount();
  map({ period: 'month', show: 'all' }, { year: 2027, month: null }); // a page outside the months shows this month
  expect(screen.getByRole('button', { name: /^4 June/ })).toBeVisible();
});
test('days that are still on their way are not shown as empty', () => {
  show({ id: 'm', type: 'heatmap', title: 'My days', width: 'full', content: { period: 'year', show: 'all' } }, { calendar: { year: 2027, month: null }, tracking: { ...tracking, covers: () => false } });
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByText('Opening…')).toBeVisible();
});
