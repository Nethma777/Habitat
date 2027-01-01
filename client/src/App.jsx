import { useEffect, useRef, useState } from 'react';
import DailyView from './editor/DailyView.jsx';
import DecorationLayer from './editor/DecorationLayer.jsx';
import Inspector from './editor/Inspector.jsx';
import PageCanvas from './editor/PageCanvas.jsx';
import Toolbox from './editor/Toolbox.jsx';
import { useAutosave } from './editor/useAutosave.js';
import { useFitScale } from './editor/useFitScale.js';
import { useIsPhone } from './editor/useIsPhone.js';
import { commit, createHistory, redo, undo } from './editor/history.js';
import { createStarterPage, PAGE_MIN_HEIGHT } from './editor/page.js';
import { pageReducer } from './editor/pageReducer.js';
import { isPage, isTracking, load } from './editor/storage.js';
import { useHasDrafts } from './sections/drafts.js';
import { createSampleTracking, formatMonth, toggleEntry } from './tracking/tracking.js';
import { useToday } from './tracking/useToday.js';

const PAGE_KEY = 'habitat:trial:page';
const TRACKING_KEY = 'habitat:trial:tracking';
const ZOOM = { min: 1, max: 3, step: 0.5 };

const isTextField = (element) => element.matches?.('textarea, input:not([type=checkbox], [type=radio])');

export default function App({ today: fixedToday, account }) {
  const today = useToday(fixedToday);
  const [history, setHistory] = useState(() => createHistory(load(PAGE_KEY, isPage) ?? createStarterPage(formatMonth(today))));
  const [tracking, setTracking] = useState(() => load(TRACKING_KEY, isTracking) ?? createSampleTracking(today));
  const page = history.present;
  const saves = [
    useAutosave(PAGE_KEY, page, isPage, (next) => setHistory(createHistory(next))),
    useAutosave(TRACKING_KEY, tracking, isTracking, setTracking),
  ];
  const typing = useHasDrafts();
  const statuses = [...saves.map((s) => s.status), typing ? 'Saving' : 'Saved'];
  const status = ['Not saved yet', 'Saving', 'Saved'].find((s) => statuses.includes(s));
  const conflicts = saves.filter((s) => s.conflict);

  const isPhone = useIsPhone();
  const [phoneView, setPhoneView] = useState('daily');
  const [zoom, setZoom] = useState(ZOOM.min);
  const [sheet, setSheet] = useState(null); // phone tools: 'add', 'change' or closed
  const [wantsDecorating, setWantsDecorating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [pageHeight, setPageHeight] = useState(PAGE_MIN_HEIGHT);

  const daily = isPhone && phoneView === 'daily';
  const decorating = wantsDecorating && !daily;
  const selected = decorating && page.decorations.find((d) => d.id === selectedId);

  const modeButton = useRef(null);
  const stage = useRef(null);
  const justAdded = useRef(false);
  const fit = useFitScale(stage, daily);
  const scale = isPhone ? fit * zoom : fit;

  const setDecorating = (on) => {
    setWantsDecorating(on);
    setSelectedId(null);
    setSheet(null);
  };

  const act = (action) => {
    setHistory((h) => commit(h, pageReducer(h.present, { pageHeight, ...action })));
    if (action.type === 'decoration/add' || action.type === 'decoration/copy') {
      setSelectedId(action.newId ?? action.decoration.id);
      setSheet(null);
      justAdded.current = true;
    }
    if (action.type === 'decoration/remove') {
      setSelectedId(null);
      setSheet(null);
      modeButton.current?.focus(); // the focused control is about to disappear
    }
  };

  useEffect(() => {
    if (!justAdded.current) return;
    justAdded.current = false;
    const added = stage.current?.querySelector('.is-selected');
    added?.focus({ preventScroll: true });
    added?.scrollIntoView?.({ block: 'center', inline: 'center' });
  }, [selectedId]);

  useEffect(() => {
    const onKey = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || isTextField(event.target)) return;
      event.preventDefault();
      setHistory(event.shiftKey ? redo : undo);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const shared = {
    page,
    tracking,
    today,
    onToggle: (habitId, date) => setTracking((t) => toggleEntry(t, habitId, date, today)),
    onSectionChange: (id, changes) => act({ type: 'section/update', id, changes }),
  };
  const toolbox = <Toolbox page={page} onAction={act} />;
  const inspector = selected && <Inspector decoration={selected} onAction={act} />;

  return (
    <div className={`app${isPhone ? ' is-phone' : ''}${daily ? ' is-daily' : ''}${decorating ? ' is-decorating' : ''}`}>
      <header className="bar">
        <strong>Habitat</strong>
        <div className="bar-actions">
          <span className={`status${status === 'Not saved yet' ? ' is-warning' : ''}`} aria-live="polite">{status}</span>
          <button type="button" disabled={!history.past.length} onClick={() => setHistory(undo)}>Undo</button>
          <button type="button" disabled={!history.future.length} onClick={() => setHistory(redo)}>Redo</button>
          {!daily && (
            <button ref={modeButton} type="button" className="primary" onClick={() => setDecorating(!decorating)}>
              {decorating ? 'Done' : 'Decorate'}
            </button>
          )}
          {account}
        </div>
      </header>

      {conflicts.length > 0 && (
        <div className="conflict" role="alert">
          <p>This journal was also changed in another tab. Which version do you want?</p>
          <button type="button" onClick={() => conflicts.forEach((s) => s.keepMine())}>Keep this version</button>
          <button type="button" onClick={() => conflicts.forEach((s) => s.loadOther())}>Load the other version</button>
        </div>
      )}

      {status === 'Not saved yet' && conflicts.length === 0 && (
        <div className="conflict" role="alert">
          <p>Your latest changes are not saved. Space on this device may be full, so try removing a photo. Habitat keeps trying while this page is open.</p>
        </div>
      )}

      {isPhone && (
        <div className="view-bar">
          <fieldset className="view-switch">
            <legend className="sr-only">View</legend>
            {[['daily', 'Daily'], ['page', 'Page']].map(([id, label]) => (
              <label key={id}>
                <input
                  type="radio"
                  name="view"
                  checked={phoneView === id}
                  onChange={() => {
                    setPhoneView(id);
                    setDecorating(false);
                  }}
                />
                {label}
              </label>
            ))}
          </fieldset>
          {!daily && (
            <div className="zoom">
              <button type="button" aria-label="Zoom out" disabled={zoom <= ZOOM.min} onClick={() => setZoom(zoom - ZOOM.step)}>−</button>
              <output>{zoom * 100}%</output>
              <button type="button" aria-label="Zoom in" disabled={zoom >= ZOOM.max} onClick={() => setZoom(zoom + ZOOM.step)}>+</button>
            </div>
          )}
        </div>
      )}

      <main className="desk">
        {decorating && !isPhone && toolbox}
        {daily ? (
          <DailyView {...shared} />
        ) : (
          <div className={`stage${isPhone && zoom > 1 ? ' is-zoomed' : ''}`} ref={stage}>
            <PageCanvas {...shared} scale={scale} onHeight={setPageHeight}>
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
        )}
        {decorating && !isPhone && (
          <div className="side">
            {inspector || <p className="panel hint">Select something on the page to change its size, angle or order.</p>}
          </div>
        )}
      </main>

      {decorating && isPhone && (
        <div className="phone-tools">
          {sheet === 'add' && toolbox}
          {sheet === 'change' && inspector}
          <div className="phone-tabs">
            <button type="button" aria-expanded={sheet === 'add'} onClick={() => setSheet(sheet === 'add' ? null : 'add')}>Add</button>
            <button type="button" aria-expanded={sheet === 'change'} disabled={!selected} onClick={() => setSheet(sheet === 'change' ? null : 'change')}>Change</button>
          </div>
        </div>
      )}
    </div>
  );
}
