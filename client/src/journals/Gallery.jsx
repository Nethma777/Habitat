import { useState } from 'react';
import PageCanvas from '../editor/PageCanvas.jsx';
import DecorationLayer from '../editor/DecorationLayer.jsx';
import { createSampleTracking } from '../tracking/tracking.js';
import { addPage, dayIn } from './addPage.js';
import { sampleYear } from './sampleYear.js';
import { MONTHS, PAGE_TYPES, titleFor } from './templates.js';

export const MonthOptions = () => (
  <>
    <option value="">General</option>
    {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
  </>
);
export const readMonth = (event) => (event.target.value ? Number(event.target.value) : null);

// Shows every page a person can add, in this journal's colours.
export default function Gallery({ journal, today, onClose }) {
  const [month, setMonth] = useState(Number(today.slice(5, 7)));
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sample] = useState(() => createSampleTracking(today));
  const [fullYear] = useState(() => sampleYear(journal.year));

  const day = dayIn(journal, month, today);

  const add = async (type) => {
    if (busy) return;
    setBusy(true);
    try {
      await addPage({ journal, type, month, day });
    } catch (error) {
      setProblem(error.message);
      setBusy(false);
    }
  };
  return (
    <section className="gallery" aria-label="Add a page">
      <div className="screen-head">
        <label className="gallery-place">Put it in <select value={month ?? ''} onChange={(event) => setMonth(readMonth(event))}><MonthOptions /></select></label>
        <button type="button" className="link" onClick={onClose}>Close</button>
      </div>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      <div className="gallery-pages">
        {Object.entries(PAGE_TYPES).map(([type, { name, about, create }]) => {
          const page = create({ journal, title: titleFor(type, month, journal), day });
          const hasMap = page.sections.some((section) => section.type === 'heatmap');
          return (
            <div className="gallery-card" key={type}>
              <div className="gallery-preview" aria-hidden="true" inert>
                <PageCanvas still page={page} date={type === 'diary' ? day : null} tracking={hasMap ? fullYear : sample} calendar={{ year: journal.year, month }} today={hasMap ? `${journal.year}-12-31` : today} scale={0.2} onToggle={() => {}} onSectionChange={() => {}}>
                  <DecorationLayer decorations={page.decorations} decorating={false} scale={0.2} pageHeight={1130} onSelect={() => {}} onAction={() => {}} />
                </PageCanvas>
              </div>
              <button type="button" aria-disabled={busy} onClick={() => add(type)}><strong>{name}</strong> <small>{about}</small></button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
