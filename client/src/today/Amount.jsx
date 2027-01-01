import { useEffect, useRef, useState } from 'react';

const MOST = 100_000;
const PAUSE = 600;
const toNumber = (text) => (text.trim() === '' ? null : Math.min(MOST, Math.max(0, Math.round(Number(text)))));

// One number box. It reports after a pause or on leaving, so typing "12" is not first saved as "1".
function NumberBox({ label, value, onCommit, max = MOST }) {
  const [text, setText] = useState(null); // only while typing
  const latest = useRef({});
  latest.current = { text, value, onCommit };
  const report = () => {
    const now = latest.current;
    if (now.text === null) return;
    const next = toNumber(now.text);
    setText(null);
    if (!Number.isNaN(next) && next !== now.value) now.onCommit(next === null ? null : Math.min(next, max));
  };
  const waiting = useRef(report);
  waiting.current = report;
  useEffect(() => {
    if (text === null) return undefined;
    const timer = setTimeout(() => waiting.current(), PAUSE);
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(() => () => waiting.current(), []);
  return (
    <input
      type="number" inputMode="numeric" min="0" max={max} step="1" aria-label={label}
      value={text ?? value ?? ''}
      onChange={(event) => setText(event.target.value)}
      onBlur={report}
      onKeyDown={(event) => event.key === 'Enter' && (event.preventDefault(), report())}
    />
  );
}

// A whole number, or hours and minutes when the unit is minutes. Empty means nothing logged.
export default function Amount({ label, unit, value, onChange }) {
  const isTime = unit === 'minutes';
  const step = isTime ? 15 : 1;
  const move = (by) => onChange(Math.min(MOST, Math.max(0, (value ?? 0) + by)));
  const [hours, minutes] = value === null ? [null, null] : [Math.floor(value / 60), value % 60];
  return (
    <div className="amount" role="group" aria-label={label}>
      <button type="button" aria-label={`${label}: ${step} less`} disabled={!value} onClick={() => move(-step)}>−</button>
      {isTime ? (
        <>
          <NumberBox label={`${label}, hours`} value={hours} onCommit={(h) => onChange(h === null && !minutes ? null : (h ?? 0) * 60 + (minutes ?? 0))} /> h
          <NumberBox label={`${label}, minutes`} value={minutes} max={59} onCommit={(m) => onChange(m === null && !hours ? null : (hours ?? 0) * 60 + (m ?? 0))} /> min
        </>
      ) : (
        <><NumberBox label={unit ? `${label}, ${unit}` : label} value={value} onCommit={onChange} /> {unit}</>
      )}
      <button type="button" aria-label={`${label}: ${step} more`} onClick={() => move(step)}>+</button>
    </div>
  );
}
