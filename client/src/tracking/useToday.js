import { useEffect, useState } from 'react';
import { localToday } from './tracking.js';

const CHECK = 30_000;

// Today's date in the person's time zone, kept right when the app stays open past midnight. `fixed` is for tests.
export function useToday(fixed, timeZone) {
  const [today, setToday] = useState(() => localToday(new Date(), timeZone));
  useEffect(() => {
    const check = () => setToday(localToday(new Date(), timeZone));
    check();
    const timer = setInterval(check, CHECK);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [timeZone]);
  return fixed ?? today;
}
