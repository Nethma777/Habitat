import { useEffect, useRef, useState } from 'react';

const PAUSE = 400;

// Keeps typing smooth and reports it once, after a pause or on leaving, so a burst of typing is one edit.
// Use `wholeOnly` for values that make no sense half typed: they are reported on leaving or Enter.
export default function DraftText({ value, onCommit, multiline = false, wholeOnly = false, ...props }) {
  const [draft, setDraft] = useState(value);
  const latest = useRef({});
  latest.current = { draft, value, onCommit };

  useEffect(() => setDraft(value), [value]);

  const report = () => {
    const now = latest.current;
    if (now.draft === now.value) return;
    // onCommit may return corrected text to show instead.
    const corrected = now.onCommit(now.draft);
    if (corrected !== undefined) setDraft(corrected);
  };

  useEffect(() => {
    if (wholeOnly || draft === value) return undefined;
    const timer = setTimeout(report, PAUSE);
    return () => clearTimeout(timer);
  }, [draft, value, wholeOnly]);

  useEffect(() => () => report(), []);

  const Field = multiline ? 'textarea' : 'input';
  return (
    <Field
      {...props}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={report}
      onKeyDown={wholeOnly ? (e) => e.key === 'Enter' && report() : undefined}
    />
  );
}
