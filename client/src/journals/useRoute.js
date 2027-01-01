import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { flushDrafts } from '../sections/drafts.js';

// Addresses: #/ is the shelf, #/journal/3 one journal, #/page/9 one page.
function read() {
  const [, screen, id] = window.location.hash.match(/^#\/(journal|page)\/(\d+)$/) ?? [];
  return screen ? { screen, id: Number(id) } : { screen: 'shelf' };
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
