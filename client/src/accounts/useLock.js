import { useCallback, useEffect, useRef } from 'react';
import { api } from './api.js';

const QUIET = 5 * 60_000;
const TELL = 60_000; // how often the server hears that someone is here
const CHECK = 10_000;
const ACTIVE = 'habitat:active'; // shared by all tabs, so a quiet tab does not lock a busy one
const OPEN = 'habitat:open'; // belongs to one tab, and is gone when the tab closes

const attempt = (work) => {
  try {
    return work();
  } catch {
    return null; // storage is blocked: each tab then looks after itself, and the server still locks
  }
};
export const markOpen = () => attempt(() => sessionStorage.setItem(OPEN, '1'));
const markClosed = () => attempt(() => sessionStorage.removeItem(OPEN));

// Habitat locks when it is opened again. Refreshing the same tab is not opening it again.
export const wasReopened = () => attempt(() => sessionStorage.getItem(OPEN)) === null;

export async function lockServer() {
  markClosed();
  await api('POST', '/lock').catch(() => {}); // without internet, the server locks by itself in a few minutes
}

// Watches for taps and typing while `isOn`, and calls `onLock` after five quiet minutes.
export function useQuietLock(isOn, onLock) {
  const latest = useRef(onLock);
  latest.current = onLock;
  const lastHere = useRef(0);
  const lastTold = useRef(0);
  const last = useCallback(() => Math.max(lastHere.current, Number(attempt(() => localStorage.getItem(ACTIVE))) || 0), []);

  useEffect(() => {
    if (!isOn) return undefined;
    let isLocked = false;
    const check = () => {
      if (!isLocked && Date.now() - last() >= QUIET) {
        isLocked = true;
        latest.current();
      }
      return isLocked;
    };
    const here = () => {
      const now = Date.now();
      lastHere.current = now;
      attempt(() => localStorage.setItem(ACTIVE, String(now)));
      if (now - lastTold.current < TELL) return;
      lastTold.current = now;
      api('POST', '/active').catch(() => {});
    };
    // A sleeping phone stops its timers, so the first tap after waking looks at the clock first.
    const onTouch = () => check() || here();
    here();
    const events = ['pointerdown', 'keydown', 'wheel', 'scroll'];
    events.forEach((name) => window.addEventListener(name, onTouch, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    const timer = setInterval(check, CHECK);
    return () => {
      events.forEach((name) => window.removeEventListener(name, onTouch, { capture: true }));
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      clearInterval(timer);
    };
  }, [isOn, last]);
}
