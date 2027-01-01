import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Section from './Section.jsx';

const tracking = { habits: [{ id: 'read', name: 'Read', color: 'lilac' }], entries: { read: { '2027-06-02': 1 } } };
const habitsSection = { id: 'h', type: 'habits', title: 'Habits', width: 'full', content: { habitIds: ['read'] } };
const show = (section, props = {}) =>
  render(<Section section={section} tracking={tracking} today="2027-06-04" onToggle={() => {}} onChange={() => {}} {...props} />);

test('a habit day is a labelled toggle button', async () => {
  const onToggle = vi.fn();
  show(habitsSection, { onToggle });
  expect(screen.getByRole('button', { name: 'Read, 2 June' })).toHaveAttribute('aria-pressed', 'true');
  const day = screen.getByRole('button', { name: 'Read, 3 June' });
  expect(day).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(day);
  expect(onToggle).toHaveBeenCalledWith('read', '2027-06-03');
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
