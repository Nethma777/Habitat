import { render, screen } from '@testing-library/react';
import App from './App.jsx';

test('opens on the June page', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'June' })).toBeVisible();
});
