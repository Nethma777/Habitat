import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { useAutosave } from './useAutosave.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); });
const isNumber = (v) => typeof v === 'number';
const start = (first = 1) => {
  const { result } = renderHook(() => {
    const [value, setValue] = useState(first);
    return { value, setValue, ...useAutosave('k', value, isNumber, setValue) };
  });
  return { now: () => result.current, edit: (v) => act(() => result.current.setValue(v)) };
};
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const leave = () => act(() => window.dispatchEvent(new Event('pagehide')));
const otherTabSaves = (v) => act(() => {
  localStorage.setItem('k', String(v));
  window.dispatchEvent(new StorageEvent('storage', { key: 'k', newValue: String(v) }));
});

test('saves one second after the last change', () => {
  const tab = start();
  expect(tab.now().status).toBe('Saved');
  tab.edit(2);
  expect(tab.now().status).toBe('Saving');
  wait(1000);
  expect(tab.now().status).toBe('Saved');
  expect(localStorage.getItem('k')).toBe('2');
});
test('says so when saving fails, and tries again', () => {
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
  const tab = start();
  tab.edit(2);
  wait(1000);
  expect(tab.now().status).toBe('Not saved yet');
  full.mockRestore();
  wait(5000);
  expect(tab.now().status).toBe('Saved');
  expect(localStorage.getItem('k')).toBe('2');
});
test('saves at once when the page is closed or hidden', () => {
  const tab = start();
  tab.edit(3);
  leave();
  expect(localStorage.getItem('k')).toBe('3');
  tab.edit(4);
  const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  hidden.mockRestore();
  expect(localStorage.getItem('k')).toBe('4');
});
test('closing a tab with no changes never writes', () => {
  start();
  localStorage.setItem('k', '99'); // newer work from another tab
  leave();
  expect(localStorage.getItem('k')).toBe('99');
});
test('a tab with no changes picks up newer work from another tab', () => {
  const tab = start();
  otherTabSaves(7);
  expect(tab.now().value).toBe(7);
  expect(tab.now().status).toBe('Saved');
});
test('when both tabs changed, nothing is overwritten until the person chooses', () => {
  const tab = start();
  tab.edit(2);
  otherTabSaves(7);
  expect(tab.now().conflict).toBe(true);
  wait(10000);
  leave();
  expect(localStorage.getItem('k')).toBe('7');
  act(() => tab.now().keepMine());
  expect(tab.now().conflict).toBe(false);
  expect(localStorage.getItem('k')).toBe('2');
});
test('the other version can be loaded instead', () => {
  const tab = start();
  tab.edit(2);
  otherTabSaves(7);
  act(() => tab.now().loadOther());
  expect(tab.now().value).toBe(7);
  expect(tab.now().conflict).toBe(false);
  expect(localStorage.getItem('k')).toBe('7');
});
