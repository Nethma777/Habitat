import { useEffect, useRef, useState } from 'react';
import { save } from './storage.js';

const DELAY = 1000;
const RETRY = 5000;

export function useAutosave(key, value) {
  const [saved, setSaved] = useState(value); // the last value safely stored
  const [failed, setFailed] = useState(false);
  const latest = useRef(value);
  latest.current = value;

  useEffect(() => {
    if (value === saved) return undefined;
    let timer;
    const attempt = () => {
      const ok = save(key, latest.current);
      setFailed(!ok);
      if (ok) setSaved(latest.current);
      else timer = setTimeout(attempt, RETRY);
    };
    timer = setTimeout(attempt, DELAY);
    return () => clearTimeout(timer);
  }, [key, value, saved]);

  useEffect(() => {
    const saveNow = () => {
      if (save(key, latest.current)) setSaved(latest.current);
    };
    window.addEventListener('pagehide', saveNow);
    return () => window.removeEventListener('pagehide', saveNow);
  }, [key]);

  if (value === saved) return 'Saved';
  return failed ? 'Not saved yet' : 'Saving';
}
