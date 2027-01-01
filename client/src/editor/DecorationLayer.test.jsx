import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DecorationLayer from './DecorationLayer.jsx';

const s1 = { id: 's1', kind: 'sticker', asset: 'flower-blue', x: 100, y: 100, width: 100, height: 100, angle: 0, content: {} };
const show = (props = {}) => {
  const onAction = vi.fn();
  render(<DecorationLayer decorations={[s1]} decorating selectedId={null} scale={1} pageHeight={1130} onSelect={() => {}} onAction={onAction} {...props} />);
  return onAction;
};
const flower = () => screen.getByRole('button', { name: 'Blue flower sticker' });
const pointer = (type, element, clientX, clientY, pointerId = 1) =>
  fireEvent[type](element, { pointerId, clientX, clientY, button: 0 });

test('one drag is one change', () => {
  const onAction = show();
  pointer('pointerDown', flower(), 110, 110);
  pointer('pointerMove', flower(), 130, 115);
  pointer('pointerMove', flower(), 150, 120);
  pointer('pointerUp', flower(), 150, 120);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onAction).toHaveBeenCalledWith({ type: 'decoration/update', id: 's1', changes: expect.objectContaining({ x: 140, y: 110 }) });
});
test('a drag follows the finger on a page shown at half size', () => {
  const onAction = show({ scale: 0.5 });
  pointer('pointerDown', flower(), 60, 60);
  pointer('pointerMove', flower(), 70, 60);
  pointer('pointerUp', flower(), 70, 60);
  expect(onAction.mock.calls[0][0].changes.x).toBe(120);
});
test('an interrupted drag changes nothing', () => {
  const onAction = show();
  pointer('pointerDown', flower(), 110, 110);
  pointer('pointerMove', flower(), 150, 120);
  pointer('pointerCancel', flower(), 150, 120);
  expect(onAction).not.toHaveBeenCalled();
  expect(flower()).toHaveStyle({ left: '100px', top: '100px' });
});
test('a second finger does not disturb a drag', () => {
  const onAction = show();
  pointer('pointerDown', flower(), 110, 110);
  pointer('pointerMove', flower(), 400, 400, 2);
  pointer('pointerUp', flower(), 400, 400, 2);
  expect(onAction).not.toHaveBeenCalled();
});
test('a tap selects without changing anything', () => {
  const onSelect = vi.fn();
  const onAction = show({ onSelect });
  pointer('pointerDown', flower(), 110, 110);
  pointer('pointerUp', flower(), 110, 110);
  expect(onSelect).toHaveBeenCalledWith('s1');
  expect(onAction).not.toHaveBeenCalled();
});
test('arrow keys move and Delete removes the focused sticker', async () => {
  const onAction = show();
  flower().focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: expect.objectContaining({ x: 105 }) });
  await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: expect.objectContaining({ y: 99 }) });
  await userEvent.keyboard('{Delete}');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/remove', id: 's1' });
});
test('outside decorating mode stickers are not controls', () => {
  show({ decorating: false });
  expect(screen.queryByRole('button', { name: 'Blue flower sticker' })).toBeNull();
  expect(screen.getByRole('img', { name: 'Blue flower sticker' })).toBeInTheDocument();
});
test('dragging keeps a width typed just before', () => {
  const onAction = vi.fn();
  const ui = (decoration) => <DecorationLayer decorations={[decoration]} decorating selectedId="s1" scale={1} pageHeight={1130} onSelect={() => {}} onAction={onAction} />;
  const { rerender } = render(ui(s1));
  pointer('pointerDown', flower(), 110, 110);
  rerender(ui({ ...s1, width: 200, height: 200, angle: 30 })); // the number field reports as it loses focus
  pointer('pointerMove', flower(), 130, 110);
  pointer('pointerUp', flower(), 130, 110);
  expect(onAction).toHaveBeenCalledWith({ type: 'decoration/update', id: 's1', changes: { x: 120, y: 100 } });
});
