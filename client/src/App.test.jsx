import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

test('opens on the June page', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'June' })).toBeVisible();
});

test('undo does not undo a logged day', async () => {
  render(<App today="2027-06-04" />);
  const day = screen.getByRole('button', { name: 'Read, 4 June' });
  const before = day.getAttribute('aria-pressed');
  await userEvent.click(day);
  await userEvent.keyboard('{Control>}z{/Control}');
  expect(day).not.toHaveAttribute('aria-pressed', before);
});

const flower = () => screen.getByRole('button', { name: 'Blue flower sticker' });
test('typing never moves or deletes the selected sticker', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByRole('button', { name: 'Decorate' }));
  flower().focus();
  const before = flower().style.left;
  await userEvent.click(screen.getByRole('textbox', { name: 'Notes' }));
  await userEvent.keyboard('{Delete}{ArrowRight}');
  expect(flower().style.left).toBe(before);
});
test('a sticker move can be undone and redone', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByRole('button', { name: 'Decorate' }));
  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  flower().focus();
  const before = flower().style.left;
  await userEvent.keyboard('{ArrowRight}');
  const after = flower().style.left;
  expect(after).not.toBe(before);
  await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(flower().style.left).toBe(before);
  await userEvent.click(screen.getByRole('button', { name: 'Redo' }));
  expect(flower().style.left).toBe(after);
});
