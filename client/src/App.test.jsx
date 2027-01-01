import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { stubServer, TestApp } from './test-app.jsx';
import { createStarterPage } from './editor/page.js';

beforeEach(() => stubServer());
afterEach(() => localStorage.clear());

test('opens the saved page', () => {
  render(<TestApp />);
  expect(screen.getByRole('heading', { level: 1, name: 'June' })).toBeVisible();
});

test('undo does not undo a logged day', async () => {
  render(<TestApp />);
  const day = screen.getByLabelText('Read, 4 June');
  const before = day.getAttribute('aria-pressed');
  await userEvent.click(day);
  await userEvent.keyboard('{Control>}z{/Control}');
  expect(day).not.toHaveAttribute('aria-pressed', before);
});

const flower = () => screen.getByLabelText('Blue flower sticker');
test('typing never moves or deletes the selected sticker', async () => {
  render(<TestApp />);
  await userEvent.click(screen.getByText('Decorate'));
  flower().focus();
  const before = flower().style.left;
  await userEvent.click(screen.getByLabelText('Notes'));
  await userEvent.keyboard('{Delete}{ArrowRight}');
  expect(flower().style.left).toBe(before);
});
test('a sticker move can be undone and redone', async () => {
  render(<TestApp />);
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
  const first = render(<TestApp />);
  await userEvent.click(screen.getByLabelText('Read, 4 June'));
  await userEvent.click(screen.getByText('Decorate'));
  flower().focus();
  await userEvent.keyboard('{ArrowRight}');
  const left = flower().style.left;
  await act(async () => window.dispatchEvent(new Event('pagehide')));
  const { content } = JSON.parse(fetch.mock.calls.at(-1)[1].body);
  first.unmount();
  render(<TestApp page={{ ...content, title: 'June' }} version={2} />);
  expect(screen.getByLabelText('Read, 4 June')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Blue flower sticker').style.left).toBe(left);
});
test('a new sticker is ready to move with the keyboard', async () => {
  render(<TestApp />);
  await userEvent.click(screen.getByText('Decorate'));
  await userEvent.click(screen.getByLabelText('Add Heart'));
  expect(screen.getByLabelText('Heart sticker')).toHaveFocus();
});
test('the page stays tall enough for its lowest sticker', () => {
  const page = createStarterPage('June');
  page.decorations[0] = { ...page.decorations[0], y: 1400, height: 100 };
  render(<TestApp page={page} />);
  expect(screen.getByRole('article')).toHaveStyle({ minHeight: '1450px' });
});
test('words typed just before closing are saved', async () => {
  render(<TestApp />);
  fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'last thought' } });
  expect(screen.getByText('Saving')).toBeInTheDocument();
  act(() => window.dispatchEvent(new Event('pagehide')));
  expect(fetch.mock.calls.at(-1)[1].body).toContain('last thought');
});
test('a chosen look changes the page, and can be undone', async () => {
  render(<TestApp />);
  const colour = () => screen.getByRole('article').style.getPropertyValue('--title');
  expect(colour()).toBe('#5C66A6');
  await userEvent.click(screen.getByText('Decorate'));
  await userEvent.click(screen.getByText('Look'));
  await userEvent.click(screen.getByLabelText('Forest'));
  expect(colour()).toBe('#4B7046');
  await userEvent.click(screen.getByText('Undo'));
  expect(colour()).toBe('#5C66A6');
});
test('explains what to do when there is no room to save', async () => {
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
  render(<TestApp />);
  await userEvent.click(screen.getByLabelText('Read, 4 June'));
  expect(await screen.findByText(/latest changes are not saved/, {}, { timeout: 4000 })).toBeInTheDocument();
  expect(screen.getByText('Not saved yet')).toBeInTheDocument();
  full.mockRestore();
});
