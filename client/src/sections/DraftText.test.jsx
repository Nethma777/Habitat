import { act, fireEvent, render, screen } from '@testing-library/react';
import DraftText from './DraftText.jsx';
import { flushDrafts, hasDrafts } from './drafts.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const box = () => screen.getByLabelText('Words');
const type = (value) => fireEvent.change(box(), { target: { value } });
const setup = (value = '') => {
  const onCommit = vi.fn();
  const ui = (v) => <DraftText aria-label="Words" value={v} onCommit={onCommit} />;
  const view = render(ui(value));
  return { onCommit, arrive: (v) => view.rerender(ui(v)) };
};

test('a letter typed while the last words are being reported is kept', () => {
  const { onCommit, arrive } = setup();
  type('a');
  act(() => vi.advanceTimersByTime(400));
  expect(onCommit).toHaveBeenLastCalledWith('a');
  type('ab');
  arrive('a');
  expect(box()).toHaveValue('ab');
  act(() => vi.advanceTimersByTime(400));
  expect(onCommit).toHaveBeenLastCalledWith('ab');
});
test('undo from outside replaces the words', () => {
  const { arrive } = setup('a');
  type('ab');
  act(() => vi.advanceTimersByTime(400));
  arrive('ab');
  arrive('a');
  expect(box()).toHaveValue('a');
});
test('words still being typed can be collected at once', () => {
  const { onCommit, arrive } = setup();
  expect(hasDrafts()).toBe(false);
  type('half a thou');
  expect(hasDrafts()).toBe(true);
  act(() => flushDrafts());
  expect(onCommit).toHaveBeenCalledWith('half a thou');
  arrive('half a thou');
  expect(hasDrafts()).toBe(false);
});
