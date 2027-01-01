import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Section from './Section.jsx';

const tracking = { habits: [{ id: 1, name: 'Read', color: 'lilac', type: 'check' }, { id: 2, name: 'Water', color: 'teal', type: 'amount', unit: 'glasses' }, { id: 3, name: 'Old', color: 'blue', type: 'check', isArchived: true }],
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
test('writing is one change when the person leaves it', async () => {
  const onChange = vi.fn();
  show({ id: 'n', type: 'writing', title: 'Notes', width: 'half', content: { text: '' } }, { onChange });
  await userEvent.type(screen.getByRole('textbox', { name: 'Notes' }), 'සුභ');
  await userEvent.tab();
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith({ content: { text: 'සුභ' } });
});
test('writing is also kept after a pause, without leaving it', async () => {
  const onChange = vi.fn();
  show({ id: 'n', type: 'writing', title: 'Notes', width: 'half', content: { text: '' } }, { onChange });
  await userEvent.type(screen.getByRole('textbox', { name: 'Notes' }), 'hi');
  expect(onChange).not.toHaveBeenCalled();
  await waitFor(() => expect(onChange).toHaveBeenCalledWith({ content: { text: 'hi' } }));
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
