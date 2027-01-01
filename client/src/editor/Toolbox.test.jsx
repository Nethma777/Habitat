import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Toolbox from './Toolbox.jsx';
import { createStarterPage } from './page.js';

const show = () => {
  const onAction = vi.fn();
  render(<Toolbox page={createStarterPage('June')} onAction={onAction} />);
  return onAction;
};
const press = (name) => userEvent.click(screen.getByRole('button', { name }));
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
  await press('Add Blush dots');
  expect(last(onAction).decoration).toMatchObject({ kind: 'tape', asset: 'tape-blush' });
  await press('Add sticky note');
  expect(last(onAction).decoration).toMatchObject({ kind: 'note', content: { text: 'New note' } });
  await press('Add label');
  expect(last(onAction).decoration).toMatchObject({ kind: 'label', content: { text: 'New label' } });
});
test('changes paper and its colour', async () => {
  const onAction = show();
  expect(screen.getByRole('radio', { name: 'Dotted' })).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Lined' }));
  expect(onAction).toHaveBeenCalledWith({ type: 'page/style', changes: { paper: 'lined' } });
  await userEvent.click(screen.getByRole('radio', { name: 'Sage' }));
  expect(onAction).toHaveBeenCalledWith({ type: 'page/style', changes: { paperColor: '#F6F8F4' } });
});
test('moves a section without dragging', async () => {
  const onAction = show();
  await press('Move Goals up');
  expect(onAction).toHaveBeenCalledWith({ type: 'section/move', id: 'goals', toIndex: 0 });
  expect(screen.getByRole('button', { name: 'Move Habits up' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Move Notes down' })).toBeDisabled();
});
test('renames and resizes a section', async () => {
  const onAction = show();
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
  const name = screen.getByRole('textbox', { name: 'Name of Goals' });
  await userEvent.clear(name);
  await userEvent.tab();
  expect(onAction).not.toHaveBeenCalled();
  expect(name).toHaveValue('Goals');
});
test('adds a section', async () => {
  const onAction = show();
  await press('Add writing');
  expect(last(onAction)).toMatchObject({ type: 'section/add', section: { type: 'writing', content: { text: '' } } });
});
test('asks before removing writing, and not before removing habits', async () => {
  const onAction = show();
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
