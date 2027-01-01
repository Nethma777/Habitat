import { useEffect } from 'react';
import { finishedBefore, periodTitle, summarize } from './progress.js';

// Shown on Today when a week, month or year has ended since the last time, if anything was logged in it.
export default function RecapOffer({ today, seen, tracking, onSeen }) {
  const { need, covers, weekStart } = tracking;
  const finished = finishedBefore(today, seen, weekStart);
  const wanted = finished.map(({ from, to }) => `${from} ${to}`).join();
  useEffect(() => { finished.forEach(({ from, to }) => need(from, to)); }, [need, wanted]); // eslint-disable-line
  const ready = finished.filter(({ from, to }) => covers(from, to) && summarize(tracking, from, to).hasData);
  if (!ready.length) return null;
  return (
    <section className="recap-offer" aria-label="Ready to look back">
      <p>Ready to look back:</p>
      {ready.map(({ period, from }) => <a key={period} href={`#/progress/${period}/${from}`} onClick={onSeen}>{periodTitle(period, from)}</a>)}
      <button type="button" className="link" onClick={onSeen}>Not now</button>
    </section>
  );
}
