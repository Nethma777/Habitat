import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { flushDrafts } from '../sections/drafts.js';

// Addresses: #/ is today, #/day/2027-06-04 another day, #/habits, #/progress/month/2027-06-04, #/journals the shelf, #/journal/3 one journal, #/page/9 one page.
const isDay = (day) => Boolean(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
function read() {
  const { hash } = window.location;
  const [, screen, id] = hash.match(/^#\/(journal|page)\/(\d+)$/) ?? [];
  if (screen) return { screen, id: Number(id) };
  const [, day] = hash.match(/^#\/day\/(20\d\d-\d\d-\d\d)$/) ?? [];
  if (isDay(day)) return { screen: 'today', day };
  const [progress, period = 'month', date] = hash.match(/^#\/progress(?:\/(week|month|year)(?:\/(20\d\d-\d\d-\d\d))?)?$/) ?? [];
  if (progress) return { screen: 'progress', period, day: isDay(date) ? date : undefined };
  return { screen: { '#/habits': 'habits', '#/journals': 'shelf' }[hash] ?? 'today' };
}
export const go = (path) => { window.location.hash = path; };

export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      flushSync(flushDrafts); // the open page collects its last words before it closes
      setRoute(read());
      document.documentElement.scrollTop = 0;
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
