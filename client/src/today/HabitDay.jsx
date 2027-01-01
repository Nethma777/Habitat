import { useState } from 'react';
import DraftText from '../sections/DraftText.jsx';
import { amountWords, comparison, suggestion } from '../tracking/tracking.js';
import Amount from './Amount.jsx';

const HINTS = {
  start: (words) => `Aim for ${words}.`,
  keep: (words) => `You're at your target. Keep to ${words}.`,
  better: (words) => `Try ${words} this time.`,
};

// One habit on one day: a tick or a number, a kind word, and a note.
export default function HabitDay({ habit, day, tracking }) {
  const [writing, setWriting] = useState(false);
  const entry = tracking.entries[habit.id]?.[day];
  const isTick = habit.type === 'check';
  const last = isTick ? null : tracking.lastBefore(habit, day);
  const hint = entry ? null : suggestion(habit, last);
  const canNote = isTick || entry;
  const saveNote = (text) => {
    const note = text.trim();
    tracking.log(habit, day, isTick && !entry?.value && !note ? null : entry?.value ?? 0, note);
  };
  const noteButton = canNote && !entry?.note && !writing && (
    <button type="button" className="note-button" aria-label={`Add a note to ${habit.name}`} onClick={() => setWriting(true)}>Note</button>
  );
  return (
    <li className={`habit-day petal-${habit.color}`}>
      <div className="habit-line">
        {isTick ? (
          <button type="button" className="habit-tick" aria-pressed={Boolean(entry?.value)} onClick={() => tracking.tick(habit, day)}>
            <span className="leaf" aria-hidden="true" />
            <span>{habit.name}</span>
          </button>
        ) : (
          <>
            <span className={`leaf${entry ? ' is-on' : ''}`} aria-hidden="true" />
            <span className="habit-title">{habit.name}</span>
            <Amount label={habit.name} unit={habit.unit} value={entry?.value ?? null} onChange={(value) => tracking.log(habit, day, value)} />
          </>
        )}
        {isTick && noteButton}
      </div>
      {!isTick && (
        <div className="habit-under">
          <p className="habit-hint" aria-live="polite">{entry ? comparison(habit, entry.value, last) : hint && HINTS[hint.kind](amountWords(habit, hint.value))}</p>
          {noteButton}
        </div>
      )}
      {canNote && (entry?.note || writing) && (
        <DraftText
          className="quiet-field"
          autoFocus={writing}
          aria-label={`Note for ${habit.name}`}
          placeholder="A short note"
          maxLength={500}
          value={entry?.note ?? ''}
          onCommit={saveNote}
        />
      )}
    </li>
  );
}
