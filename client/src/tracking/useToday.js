import { useEffect, useState } from 'react';
import { localToday } from './tracking.js';

// Today's date, kept right when the app stays open past midnight. `fixed` is for tests.
export function useToday(fixed) {
  const [today, setToday] = useState(localToday);
  useEffect(() => {
    let timer;
    const check = () => {
      clearTimeout(timer);
      const now = new Date();
      setToday(localToday(now));
      timer = setTimeout(check, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now + 50);
    };
    check();
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return fixed ?? today;
}
