import { useEffect, useRef, useState } from 'react';
import DailyView from './editor/DailyView.jsx';
import DecorationLayer from './editor/DecorationLayer.jsx';
import Inspector from './editor/Inspector.jsx';
import PageCanvas from './editor/PageCanvas.jsx';
import Toolbox from './editor/Toolbox.jsx';
import { useFitScale } from './editor/useFitScale.js';
import { useIsPhone } from './editor/useIsPhone.js';
import { commit, createHistory, redo, undo } from './editor/history.js';
import { PAGE_MIN_HEIGHT } from './editor/page.js';
import { pageReducer } from './editor/pageReducer.js';
import { startFrom, usePageSave } from './editor/usePageSave.js';
import { useHasDrafts } from './sections/drafts.js';
import { go } from './journals/useRoute.js';
import { SaveStatus } from './today/Today.jsx';
import { useToday } from './tracking/useToday.js';

const ZOOM = { min: 1, max: 3, step: 0.5 };

const isTextField = (element) => Boolean(element.closest?.('textarea, input:not([type=checkbox], [type=radio]), [contenteditable=true]'));

// `saved` is the page as the server has it: its id, version and page.
// `goalMonth` has the first and last day of a month page, whose goals come from `tracking`.
export default function App({ userId, saved, today: fixedToday, tracking, goalMonth = null, calendar = null, date = null, account, nav }) {
  const today = useToday(fixedToday);
  const [start] = useState(() => startFrom(userId, saved));
  const [history, setHistory] = useState(() => createHistory(start.page));
  const page = history.present;
  const pageSave = usePageSave({ userId, id: saved.id, start, page, onLoad: (next) => setHistory(createHistory(next)) });
  const { need } = tracking;
  useEffect(() => { if (goalMonth) need(goalMonth.start, goalMonth.end); }, [need, goalMonth?.start, goalMonth?.end]);
  const typing = useHasDrafts();
  const statuses = [pageSave.status, tracking.status, typing ? 'Saving' : 'Saved'];
  const status = ['Not saved yet', 'Saving', 'Saved'].find((s) => statuses.includes(s));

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
    goalMonth,
    date, // the day of a diary page
    calendar, // the year and month of this page, for heat maps
    // A tick changes here. A number needs a place to type it, so its day opens.
    onToggle: (habit, date) => (habit.type === 'amount' ? go(`/day/${date}`) : tracking.tick(habit, date)),
    onSectionChange: (id, changes) => act({ type: 'section/update', id, changes }),
  };
  const toolbox = <Toolbox page={page} habits={tracking.habits} onAction={act} />;
  const inspector = selected && <Inspector decoration={selected} onAction={act} />;

  return (
    <div className={`app${isPhone ? ' is-phone' : ''}${daily ? ' is-daily' : ''}${decorating ? ' is-decorating' : ''}`}>
      <header className="bar">
        <a className="brand" href="#/"><strong>Habitat</strong></a>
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
      {nav}

      {pageSave.conflict && (
        <div className="conflict" role="alert">
          <p>This was also changed in another tab or on another device. Which version do you want?</p>
          <button type="button" onClick={() => pageSave.keepMine()}>Keep this version</button>
          <button type="button" onClick={() => pageSave.loadOther()}>Load the other version</button>
        </div>
      )}

      <SaveStatus tracking={tracking} />
      {pageSave.status === 'Not saved yet' && !pageSave.conflict && (
        <div className="conflict" role="alert">
          <p>{pageSave.problem ?? 'Your latest changes are not saved. Space on this device may be full. Habitat keeps trying while this page is open.'}</p>
        </div>
      )}

      {isPhone && (
        <section className="view-bar" aria-label="Page view">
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
        </section>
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
