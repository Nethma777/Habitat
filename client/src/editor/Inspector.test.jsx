import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Inspector from './Inspector.jsx';

const s1 = { id: 's1', kind: 'sticker', asset: 'flower-blue', x: 100, y: 100, width: 100, height: 100, angle: 0, content: {} };
const show = (decoration = s1) => {
  const onAction = vi.fn();
  render(<Inspector decoration={decoration} onAction={onAction} />);
  return onAction;
};
const fill = async (name, value) => {
  const field = screen.getByLabelText(name);
  await userEvent.clear(field);
  await userEvent.type(field, value);
  await userEvent.tab();
  return field;
};

test('sets an exact angle', async () => {
  const onAction = show();
  await fill('Angle', '45');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: { angle: 45 } });
});
test('sets width from the centre', async () => {
  const onAction = show();
  await fill('Width', '200');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: { x: 50, y: 50, width: 200, height: 200 } });
});
test('an empty number goes back to the real one', async () => {
  const onAction = show();
  const field = screen.getByLabelText('Width');
  await userEvent.clear(field);
  await userEvent.tab();
  expect(onAction).not.toHaveBeenCalled();
  expect(field).toHaveValue(100);
});
test('each button sends its action', async () => {
  const onAction = show();
  const press = async (name) => {
    await userEvent.click(screen.getByRole('button', { name }));
    return onAction.mock.lastCall[0];
  };
  expect(await press('Bring forward')).toEqual({ type: 'decoration/order', id: 's1', direction: 'forward' });
  expect(await press('Send back')).toEqual({ type: 'decoration/order', id: 's1', direction: 'back' });
  expect(await press('Copy')).toMatchObject({ type: 'decoration/copy', id: 's1', newId: expect.any(String) });
  expect(await press('Delete')).toEqual({ type: 'decoration/remove', id: 's1' });
});
test('notes have editable words', async () => {
  const onAction = show({ ...s1, kind: 'note', asset: 'note', content: { text: '' } });
  await fill('Text', 'hello');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: { content: { text: 'hello' } } });
});
test('a slow typist can finish a number', async () => {
  const onAction = show();
  const field = screen.getByLabelText('Width');
  await userEvent.clear(field);
  await userEvent.type(field, '2');
  await new Promise((done) => setTimeout(done, 600));
  expect(onAction).not.toHaveBeenCalled();
  await userEvent.type(field, '00{Enter}');
  expect(onAction).toHaveBeenCalledWith({ type: 'decoration/update', id: 's1', changes: expect.objectContaining({ width: 200 }) });
});
test('a photo can change frame and caption', async () => {
  const content = { src: 'data:image/jpeg;base64,AA==', text: '' };
  const onAction = show({ ...s1, kind: 'photo', asset: 'polaroid', content });
  await userEvent.selectOptions(screen.getByLabelText('Frame'), 'Oval');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: { asset: 'oval' } });
  await fill('Caption', 'beach day');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: { content: { ...content, text: 'beach day' } } });
});
test('a note can change style', async () => {
  const onAction = show({ ...s1, kind: 'note', asset: 'note', content: { text: 'hi' } });
  await userEvent.selectOptions(screen.getByLabelText('Style'), 'Blush note');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: { asset: 'note-blush' } });
});
