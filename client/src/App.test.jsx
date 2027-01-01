import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { createStarterPage } from './editor/page.js';

afterEach(() => localStorage.clear());

test('opens on a page for this month', () => {
  render(<App today="2027-06-04" />);
  expect(screen.getByRole('heading', { level: 1, name: 'June' })).toBeVisible();
});

test('undo does not undo a logged day', async () => {
  render(<App today="2027-06-04" />);
  const day = screen.getByLabelText('Read, 4 June');
  const before = day.getAttribute('aria-pressed');
  await userEvent.click(day);
  await userEvent.keyboard('{Control>}z{/Control}');
  expect(day).not.toHaveAttribute('aria-pressed', before);
});

const flower = () => screen.getByLabelText('Blue flower sticker');
test('typing never moves or deletes the selected sticker', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByText('Decorate'));
  flower().focus();
  const before = flower().style.left;
  await userEvent.click(screen.getByLabelText('Notes'));
  await userEvent.keyboard('{Delete}{ArrowRight}');
  expect(flower().style.left).toBe(before);
});
test('a sticker move can be undone and redone', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByText('Decorate'));
  expect(screen.getByText('Undo')).toBeDisabled();
  flower().focus();
  const before = flower().style.left;
  await userEvent.keyboard('{ArrowRight}');
  const after = flower().style.left;
  expect(after).not.toBe(before);
  await userEvent.click(screen.getByText('Undo'));
  expect(flower().style.left).toBe(before);
  await userEvent.click(screen.getByText('Redo'));
  expect(flower().style.left).toBe(after);
});

test('a marked day and a moved sticker are still there next time', async () => {
  const first = render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByLabelText('Read, 4 June'));
  await userEvent.click(screen.getByText('Decorate'));
  flower().focus();
  await userEvent.keyboard('{ArrowRight}');
  const left = flower().style.left;
  act(() => window.dispatchEvent(new Event('pagehide')));
  first.unmount();
  render(<App today="2027-06-04" />);
  expect(screen.getByLabelText('Read, 4 June')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Blue flower sticker').style.left).toBe(left);
});
test('a new sticker is ready to move with the keyboard', async () => {
  render(<App today="2027-06-04" />);
  await userEvent.click(screen.getByText('Decorate'));
  await userEvent.click(screen.getByLabelText('Add Heart'));
  expect(screen.getByLabelText('Heart sticker')).toHaveFocus();
});
test('the page stays tall enough for its lowest sticker', () => {
  const page = createStarterPage('June');
  page.decorations[0] = { ...page.decorations[0], y: 1400, height: 100 };
  localStorage.setItem('habitat:trial:page', JSON.stringify(page));
  render(<App today="2027-06-04" />);
  expect(screen.getByRole('article')).toHaveStyle({ minHeight: '1450px' });
});
test('words typed just before closing are saved', async () => {
  render(<App today="2027-06-04" />);
  fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'last thought' } });
  expect(screen.getByText('Saving')).toBeInTheDocument();
  act(() => window.dispatchEvent(new Event('pagehide')));
  expect(localStorage.getItem('habitat:trial:page')).toContain('last thought');
});
