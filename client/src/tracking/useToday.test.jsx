import { act, renderHook } from '@testing-library/react';
import { useToday } from './useToday.js';

beforeEach(() => vi.useFakeTimers({ now: new Date(2027, 5, 4, 23, 59, 30) }));
afterEach(() => vi.useRealTimers());

test('moves to the new day at midnight', () => {
  const { result } = renderHook(() => useToday());
  expect(result.current).toBe('2027-06-04');
  act(() => vi.advanceTimersByTime(31_000));
  expect(result.current).toBe('2027-06-05');
});
test('checks the day when the person comes back', () => {
  const { result } = renderHook(() => useToday());
  vi.setSystemTime(new Date(2027, 5, 6, 8));
  act(() => window.dispatchEvent(new Event('focus')));
  expect(result.current).toBe('2027-06-06');
});
