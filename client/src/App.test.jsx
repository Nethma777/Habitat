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
