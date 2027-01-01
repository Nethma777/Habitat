import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

beforeEach(() => {
  window.matchMedia = (query) => ({ matches: query === '(max-width: 767px)', addEventListener() {}, removeEventListener() {} });
});
afterEach(() => { delete window.matchMedia; localStorage.clear(); });

test('a phone opens in Daily view without placed stickers', () => {
  render(<App today="2027-06-04" />);
  expect(screen.getByLabelText('Daily')).toBeChecked();
  expect(screen.queryByTestId('decoration-layer')).toBeNull();
});
test('Page view shows decorations, and marks carry over', async () => {
  render(<App today="2027-06-04" />);
  const before = screen.getByLabelText('Read, 4 June').getAttribute('aria-pressed');
  await userEvent.click(screen.getByLabelText('Read, 4 June'));
  await userEvent.click(screen.getByLabelText('Page'));
  expect(screen.getByTestId('decoration-layer')).toBeVisible();
  expect(screen.getByLabelText('Read, 4 June')).not.toHaveAttribute('aria-pressed', before);
});
test('zoom goes from 100% to 300%', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByLabelText('Page'));
  expect(screen.getByLabelText('Zoom out')).toBeDisabled();
  for (let i = 0; i < 4; i++) await userEvent.click(screen.getByLabelText('Zoom in'));
  expect(screen.getByText('300%')).toBeVisible();
  expect(screen.getByLabelText('Zoom in')).toBeDisabled();
});
test('tools open from the bottom, and close after adding something', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByLabelText('Page'));
  await userEvent.click(screen.getByText('Decorate'));
  expect(screen.queryByLabelText('Add Heart')).toBeNull();
  await userEvent.click(screen.getByText('Add'));
  await userEvent.click(screen.getByLabelText('Add Heart'));
  expect(screen.queryByLabelText('Add Heart')).toBeNull();
  expect(screen.getByLabelText('Heart sticker')).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(screen.getByText('Change'));
  expect(screen.getByLabelText('Angle')).toBeVisible();
});
test('going back to Daily view stops decorating', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByLabelText('Page'));
  await userEvent.click(screen.getByText('Decorate'));
  await userEvent.click(screen.getByLabelText('Daily'));
  await userEvent.click(screen.getByLabelText('Page'));
  expect(screen.getByText('Decorate')).toBeVisible();
});
