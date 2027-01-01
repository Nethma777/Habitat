import { useEffect, useState } from 'react';
import PageCanvas from './editor/PageCanvas.jsx';
import { commit, createHistory, redo, undo } from './editor/history.js';
import { createStarterPage } from './editor/page.js';
import { pageReducer } from './editor/pageReducer.js';
import { createSampleTracking, localToday, toggleEntry } from './tracking/tracking.js';

const isTextField = (element) => element.matches('textarea, input:not([type=checkbox], [type=radio])');

export default function App({ today = localToday() }) {
  const [history, setHistory] = useState(() => createHistory(createStarterPage()));
  const [tracking, setTracking] = useState(() => createSampleTracking(today));
  const page = history.present;

  const act = (action) => setHistory((h) => commit(h, pageReducer(h.present, action)));

  useEffect(() => {
    const onKey = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || isTextField(event.target)) return;
      event.preventDefault();
      setHistory(event.shiftKey ? redo : undo);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main className="desk">
      <PageCanvas
        page={page}
        tracking={tracking}
        today={today}
        onToggle={(habitId, date) => setTracking((t) => toggleEntry(t, habitId, date, today))}
        onSectionChange={(id, changes) => act({ type: 'section/update', id, changes })}
      />
    </main>
  );
}
