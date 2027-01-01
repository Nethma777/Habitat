import { useEffect, useRef, useState } from 'react';
import DecorationLayer from './editor/DecorationLayer.jsx';
import Inspector from './editor/Inspector.jsx';
import PageCanvas from './editor/PageCanvas.jsx';
import Toolbox from './editor/Toolbox.jsx';
import { useFitScale } from './editor/useFitScale.js';
import { commit, createHistory, redo, undo } from './editor/history.js';
import { createStarterPage, PAGE_MIN_HEIGHT } from './editor/page.js';
import { pageReducer } from './editor/pageReducer.js';
import { isPage, isTracking, load } from './editor/storage.js';
import { useAutosave } from './editor/useAutosave.js';
import { createSampleTracking, formatMonth, localToday, toggleEntry } from './tracking/tracking.js';

const PAGE_KEY = 'habitat:trial:page';
const TRACKING_KEY = 'habitat:trial:tracking';

const isTextField = (element) => element.matches('textarea, input:not([type=checkbox], [type=radio])');

export default function App({ today = localToday() }) {
  const [history, setHistory] = useState(() => createHistory(load(PAGE_KEY, isPage) ?? createStarterPage(formatMonth(today))));
  const [tracking, setTracking] = useState(() => load(TRACKING_KEY, isTracking) ?? createSampleTracking(today));
  const [decorating, setDecorating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [pageHeight, setPageHeight] = useState(PAGE_MIN_HEIGHT);
  const modeButton = useRef(null);
  const stage = useRef(null);
  const scale = useFitScale(stage);
  const page = history.present;
  const statuses = [useAutosave(PAGE_KEY, page), useAutosave(TRACKING_KEY, tracking)];
  const status = ['Not saved yet', 'Saving', 'Saved'].find((s) => statuses.includes(s));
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
          <span className={`status${status === 'Not saved yet' ? ' is-warning' : ''}`} aria-live="polite">{status}</span>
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
      <main className={`desk${decorating ? ' is-decorating' : ''}`}>
        {decorating && <Toolbox page={page} onAction={act} />}
        <div className="stage" ref={stage}>
          <PageCanvas
            page={page}
            tracking={tracking}
            today={today}
            scale={scale}
            onToggle={(habitId, date) => setTracking((t) => toggleEntry(t, habitId, date, today))}
            onSectionChange={(id, changes) => act({ type: 'section/update', id, changes })}
            onHeight={setPageHeight}
          >
            <DecorationLayer
              decorations={page.decorations}
              decorating={decorating}
              selectedId={selectedId}
              scale={scale}
              pageHeight={pageHeight}
              onSelect={setSelectedId}
              onAction={act}
            />
          </PageCanvas>
        </div>
        {decorating && (
          <div className="side">
            {selected ? <Inspector decoration={selected} onAction={act} /> : <p className="panel hint">Select something on the page to change its size, angle or order.</p>}
          </div>
        )}
      </main>
    </>
  );
}
