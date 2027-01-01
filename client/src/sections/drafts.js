import { useSyncExternalStore } from 'react';

// Text boxes whose words have not reached the page yet. Saving collects them before the app closes.
const drafts = new Map(); // text box -> report function
const listeners = new Set();
const announce = () => listeners.forEach((listener) => listener());

export function setDraftPending(box, report) {
  if (drafts.get(box) === report) return;
  drafts.set(box, report);
  announce();
}
export function clearDraft(box) {
  if (drafts.delete(box)) announce();
}
export const hasDrafts = () => drafts.size > 0;
export const flushDrafts = () => [...drafts.values()].forEach((report) => report());

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useHasDrafts = () => useSyncExternalStore(subscribe, hasDrafts);
