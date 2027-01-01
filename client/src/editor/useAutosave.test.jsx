import { act, renderHook } from '@testing-library/react';
import { useAutosave } from './useAutosave.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); });
const start = () => renderHook(({ v }) => useAutosave('k', v), { initialProps: { v: 1 } });
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

test('saves one second after the last change', () => {
  const { result, rerender } = start();
  expect(result.current).toBe('Saved');
  rerender({ v: 2 });
  expect(result.current).toBe('Saving');
  wait(1000);
  expect(result.current).toBe('Saved');
  expect(localStorage.getItem('k')).toBe('2');
});
test('says so when saving fails, and tries again', () => {
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
  const { result, rerender } = start();
  rerender({ v: 2 });
  wait(1000);
  expect(result.current).toBe('Not saved yet');
  full.mockRestore();
  wait(5000);
  expect(result.current).toBe('Saved');
  expect(localStorage.getItem('k')).toBe('2');
});
test('saves at once when the page is closed', () => {
  const { rerender } = start();
  rerender({ v: 3 });
  act(() => window.dispatchEvent(new Event('pagehide')));
  expect(localStorage.getItem('k')).toBe('3');
});
