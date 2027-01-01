import { useEffect, useRef, useState } from 'react';
import DecorationLayer from './editor/DecorationLayer.jsx';
import Inspector from './editor/Inspector.jsx';
import PageCanvas from './editor/PageCanvas.jsx';
import { commit, createHistory, redo, undo } from './editor/history.js';
import { createStarterPage, PAGE_MIN_HEIGHT } from './editor/page.js';
import { pageReducer } from './editor/pageReducer.js';
import { createSampleTracking, localToday, toggleEntry } from './tracking/tracking.js';

const isTextField = (element) => element.matches('textarea, input:not([type=checkbox], [type=radio])');

export default function App({ today = localToday() }) {
  const [history, setHistory] = useState(() => createHistory(createStarterPage()));
  const [tracking, setTracking] = useState(() => createSampleTracking(today));
  const [decorating, setDecorating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [pageHeight, setPageHeight] = useState(PAGE_MIN_HEIGHT);
  const modeButton = useRef(null);
  const page = history.present;
  const selected = decorating && page.decorations.find((d) => d.id === selectedId);

  const act = (action) => {
    setHistory((h) => commit(h, pageReducer(h.present, action)));
    if (action.type === 'decoration/add') setSelectedId(action.decoration.id);
    if (action.type === 'decoration/copy') setSelectedId(action.newId);
    if (action.type === 'decoration/remove') {
      setSelectedId(null);
      modeButton.current?.focus(); // the focused control is about to disappear
    }
  };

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
    <>
      <header className="bar">
        <strong>Habitat</strong>
        <div className="bar-actions">
          <button type="button" disabled={!history.past.length} onClick={() => setHistory(undo)}>Undo</button>
          <button type="button" disabled={!history.future.length} onClick={() => setHistory(redo)}>Redo</button>
          <button
            ref={modeButton}
            type="button"
            className="primary"
            onClick={() => {
              setDecorating(!decorating);
              setSelectedId(null);
            }}
          >
            {decorating ? 'Done' : 'Decorate'}
          </button>
        </div>
      </header>
      <main className="desk">
        <PageCanvas
          page={page}
          tracking={tracking}
          today={today}
          onToggle={(habitId, date) => setTracking((t) => toggleEntry(t, habitId, date, today))}
          onSectionChange={(id, changes) => act({ type: 'section/update', id, changes })}
          onHeight={setPageHeight}
        >
          <DecorationLayer
            decorations={page.decorations}
            decorating={decorating}
            selectedId={selectedId}
            scale={1}
            pageHeight={pageHeight}
            onSelect={setSelectedId}
            onAction={act}
          />
        </PageCanvas>
        {selected && <Inspector decoration={selected} onAction={act} />}
      </main>
    </>
  );
}
