import { useEffect, useRef, useState } from 'react';
import { clearDraft, setDraftPending } from './drafts.js';

const PAUSE = 400;

// Keeps typing smooth and reports it once, after a pause or on leaving, so a burst of typing is one edit.
// Use `wholeOnly` for values that make no sense half typed: they are reported on leaving or Enter.
export default function DraftText({ value, onCommit, multiline = false, wholeOnly = false, ...props }) {
  const [draft, setDraft] = useState(value);
  const reported = useRef(value); // the last text this box and the page agreed on
  const latest = useRef({});
  latest.current = { draft, value, onCommit };

  // Our own report coming back must not replace letters typed since. Only an outside change, such as undo, may.
  useEffect(() => {
    if (value === reported.current) return;
    reported.current = value;
    setDraft(value);
  }, [value]);

  const [report] = useState(() => () => {
    const now = latest.current;
    if (now.draft === now.value) return;
    reported.current = now.draft;
    // onCommit may return corrected text to show instead.
    const corrected = now.onCommit(now.draft);
    if (corrected !== undefined) {
      reported.current = corrected;
      setDraft(corrected);
    }
  });

  useEffect(() => {
    if (draft === value) return undefined;
    setDraftPending(report, report);
    const timer = wholeOnly ? undefined : setTimeout(report, PAUSE);
    return () => {
      clearTimeout(timer);
      clearDraft(report);
    };
  }, [draft, value, wholeOnly, report]);

  useEffect(() => () => report(), [report]);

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
