import { useState } from 'react';
import { formatDay, lastDays, weekdayLetter } from '../tracking/tracking.js';
import DraftText from './DraftText.jsx';
import { newId } from '../editor/newId.js';

function Habits({ section, tracking, today, days, ahead, onToggle }) {
  const dates = lastDays(today, days, ahead);
  const habits = section.content.habitIds
    .map((id) => tracking.habits.find((habit) => habit.id === id))
    .filter(Boolean);
  return (
    <div className="habits" style={{ '--days': dates.length }}>
      <div className="habit-row habit-days" aria-hidden="true">
        <span />
        {dates.map((date) => (
          <span key={date} className={date === today ? 'is-today' : undefined}>
            <small>{weekdayLetter(date)}</small>
            {Number(date.slice(8))}
          </span>
        ))}
      </div>
      {habits.map((habit) => (
        <div className={`habit-row petal-${habit.color}`} role="group" aria-label={habit.name} key={habit.id}>
          <span className="habit-name">{habit.name}</span>
          {dates.map((date) => (
            <button
              type="button"
              key={date}
              className="petal"
              aria-label={`${habit.name}, ${formatDay(date)}`}
              aria-pressed={Boolean(tracking.entries[habit.id]?.[date])}
              disabled={date > today}
              onClick={() => onToggle(habit.id, date)}
            >
              <span />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function Goals({ section, onChange }) {
  const [text, setText] = useState('');
  const { items } = section.content;
  const save = (next) => onChange({ content: { items: next } });
  const add = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    save([...items, { id: newId(), text: text.trim(), done: false }]);
    setText('');
  };
  return (
    <>
      <ul className="goals">
        {items.map((item) => (
          <li key={item.id}>
            <label>
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => save(items.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)))}
              />
              <span>{item.text}</span>
            </label>
          </li>
        ))}
      </ul>
      <form onSubmit={add}>
        <input
          className="quiet-field"
          aria-label="Add a goal"
          placeholder="Add a goal"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </form>
    </>
  );
}

function Writing({ section, onChange }) {
  return (
    <DraftText
      multiline
      className="writing"
      aria-label={section.title}
      placeholder="Write anything"
      value={section.content.text}
      onCommit={(text) => onChange({ content: { text } })}
    />
  );
}

const TYPES = { habits: Habits, goals: Goals, writing: Writing };

export default function Section({ days = 14, ahead = 1, ...props }) {
  const { section } = props;
  const Body = TYPES[section.type];
  return (
    <section className={`section section-${section.width}`}>
      <h2>{section.title}</h2>
      <Body days={days} ahead={ahead} {...props} />
    </section>
  );
}
