import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { flushDrafts, hasDrafts } from '../sections/drafts.js';
import { load, save } from './storage.js';

const DELAY = 1000;
const RETRY = 5000;

// Saves `value` after a pause. `onLoad` receives newer work saved by another tab.
// When this tab and another both changed, nothing is written until the person chooses.
export function useAutosave(key, value, isValid, onLoad) {
  const [saved, setSaved] = useState(value); // the last value safely stored
  const [failed, setFailed] = useState(false);
  const [conflict, setConflict] = useState(false);
  const now = useRef({});
  now.current = { value, saved, conflict, isValid, onLoad };

  const store = () => {
    const ok = save(key, now.current.value);
    setFailed(!ok);
    if (ok) setSaved(now.current.value);
    return ok;
  };

  const adopt = () => {
    const next = load(key, now.current.isValid);
    setConflict(false);
    if (next === null) return;
    setSaved(next);
    now.current.onLoad(next);
  };

  useEffect(() => {
    if (value === saved || conflict) return undefined;
    let timer;
    const attempt = () => {
      if (!store()) timer = setTimeout(attempt, RETRY);
    };
    timer = setTimeout(attempt, DELAY);
    return () => clearTimeout(timer);
  }, [key, value, saved, conflict]);

  useEffect(() => {
    const saveNow = () => {
      flushSync(flushDrafts); // collect words still being typed
      if (now.current.value !== now.current.saved && !now.current.conflict) store();
    };
    // Phones may end a hidden page without any other warning.
    const onHide = () => document.visibilityState === 'hidden' && saveNow();
    const onOtherTab = (event) => {
      if (event.key !== key || event.newValue === null) return;
      if (now.current.value !== now.current.saved || hasDrafts()) setConflict(true);
      else adopt();
    };
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('storage', onOtherTab);
    return () => {
      window.removeEventListener('pagehide', saveNow);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('storage', onOtherTab);
    };
  }, [key]);

  const status = value === saved && !conflict ? 'Saved' : failed || conflict ? 'Not saved yet' : 'Saving';
  return {
    status,
    conflict,
    keepMine: () => {
      setConflict(false);
      store();
    },
    loadOther: adopt,
  };
}
