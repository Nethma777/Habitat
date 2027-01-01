import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { GoalLine } from '../today/Goals.jsx';
import HeatMap from '../progress/HeatMap.jsx';
import { daysOf, readable } from '../progress/progress.js';
import { amountWords, formatDay, isLogged, lastDays, monthOf, weekdayLetter } from '../tracking/tracking.js';
import DraftText from './DraftText.jsx';
import { nextPrompt } from './prompts.js';
import RichText from './RichText.jsx';
import { docOf, withDoc } from './writing.js';
import { newId } from '../editor/newId.js';

// A month in parts that fit the page: two halves, or weeks on a phone.
function monthParts(month, days) {
  const all = daysOf(month.start, month.end);
  const size = days > 7 ? 16 : 7;
  return Array.from({ length: Math.ceil(all.length / size) }, (_, i) => all.slice(i * size, (i + 1) * size));
}

function Habits({ section, tracking, goalMonth, today, days, ahead, onToggle }) {
  const [turned, setTurned] = useState(null); // the part of the month a person turned to
  const { need } = tracking;
  useEffect(() => { if (goalMonth) need?.(goalMonth.start, goalMonth.end); }, [need, goalMonth?.start, goalMonth?.end]);
  const parts = goalMonth ? monthParts(goalMonth, days) : null;
  // This month opens at today, an earlier one at its end, and a later one at its start.
  const natural = parts && (today > goalMonth.end ? parts.length - 1 : Math.max(0, parts.findIndex((part) => part.includes(today))));
  const index = turned ?? natural;
  const dates = parts ? parts[index] : lastDays(today, days, ahead);
  // An empty list means all of them. Pages from before real habits hold the names of examples, which match nothing.
  const active = tracking.habits.filter((habit) => !habit.isArchived);
  const chosen = active.filter((habit) => section.content.habitIds.includes(String(habit.id)));
  const habits = chosen.length ? chosen : active;
  if (!habits.length) return <p>Your habits will show here. <a href="#/habits">Choose your first habit</a></p>;
  return (
    <div className="habits" style={{ '--days': parts ? parts[0].length : dates.length }}>
      {parts && (
        <div className="month-turn">
          <button type="button" aria-label="Earlier days" disabled={index === 0} onClick={() => setTurned(index - 1)}>←</button>
          <span aria-live="polite">{Number(dates[0].slice(8))} to {formatDay(dates.at(-1))}</span>
          <button type="button" aria-label="Later days" disabled={index === parts.length - 1} onClick={() => setTurned(index + 1)}>→</button>
        </div>
      )}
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
          {dates.map((date) => {
            const entry = tracking.entries[habit.id]?.[date];
            const on = isLogged(habit, entry);
            const isTick = habit.type === 'check';
            const amount = isTick ? '' : on ? `: ${amountWords(habit, entry.value)}` : ': nothing logged';
            return (
              <button
                type="button"
                key={date}
                className={`petal${on ? ' is-on' : ''}`}
                aria-label={`${habit.name}, ${formatDay(date)}${amount}`}
                title={isTick ? undefined : `${formatDay(date)}${amount}`}
                aria-pressed={isTick ? on : undefined}
                disabled={date > today}
                onClick={() => onToggle(habit, date)}
              >
                <span />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Goals({ section, onChange, tracking, goalMonth }) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState(null);
  const act = (work) => {
    setProblem(null);
    return work.catch((error) => setProblem(error.message));
  };
  const monthGoals = goalMonth ? tracking.goals.filter((goal) => goal.period === 'month' && goal.start === goalMonth.start) : [];
  const { items } = section.content;
  const save = (next) => onChange({ content: { items: next } });
  const add = (event) => {
    event.preventDefault();
    const title = text.trim();
    if (!title) return;
    if (goalMonth) {
      const details = { title, category: 'Personal', period: 'month', date: goalMonth.start, habitId: null, targetDays: null };
      act(tracking.addGoal(details).then(() => setText((now) => (now.trim() === title ? '' : now))));
      return;
    }
    save([...items, { id: newId(), text: title, done: false }]);
    setText('');
  };
  return (
    <>
      <ul className="goals">
        {monthGoals.map((goal) => <GoalLine key={`goal ${goal.id}`} goal={goal} onTick={() => act(tracking.changeGoal(goal.id, { isDone: !goal.isDone }))} />)}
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
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </form>
      {problem && <p className="form-error" role="alert">{problem}</p>}
    </>
  );
}

// The writing tools are large, so they arrive after the page is already on screen.
// If the connection drops before that, the words can still be read.
const ReadOnly = ({ doc }) => (
  <>
    <RichText doc={doc} />
    <p className="form-error" role="alert">The writing tools could not load. Check your connection, then refresh to write here.</p>
  </>
);
const RichEditor = lazy(() => import('./RichEditor.jsx').catch(() => ({ default: ReadOnly })));

// A question above the writing. It can be changed, skipped for another one, or removed.
function Prompt({ prompt, still, onChange, onRemove }) {
  if (still) return <p className="prompt-words">{prompt}</p>;
  return (
    <div className="prompt">
      <DraftText
        multiline
        wholeOnly
        rows={1}
        maxLength={300}
        className="prompt-words"
        aria-label="Question"
        value={prompt}
        onCommit={(text) => {
          const next = text.trim();
          if (next && next !== prompt) onChange(next);
          return next || prompt;
        }}
      />
      <div className="prompt-buttons">
        <button type="button" onClick={() => onChange(nextPrompt(prompt))}>Another question</button>
        <button type="button" onClick={onRemove}>Remove question</button>
      </div>
    </div>
  );
}

function Writing({ section: { title, content }, still, onChange }) {
  const doc = useMemo(() => docOf(content), [content.doc, content.text]);
  const now = useRef(content);
  now.current = content;
  const change = (next) => {
    now.current = next;
    onChange({ content: next });
  };
  const { prompt } = content;
  return (
    <>
      {prompt !== undefined && (
        <Prompt
          prompt={prompt}
          still={still}
          onChange={(next) => change({ ...now.current, prompt: next })}
          onRemove={() => {
            const { prompt: removed, ...rest } = now.current;
            change(rest);
          }}
        />
      )}
      {still ? <RichText doc={doc} /> : (
        <Suspense fallback={<RichText doc={doc} />}>
          <RichEditor label={title} doc={doc} onCommit={(next) => change(withDoc(now.current, next))} />
        </Suspense>
      )}
    </>
  );
}

// A heat map of the page's own month or year. A page outside the months shows the current month.
function Heatmap({ section, tracking, today, calendar }) {
  const [picked, setPicked] = useState(null);
  const { period, show } = section.content;
  const year = calendar?.year ?? Number(today.slice(0, 4));
  const { start, end } = period === 'year'
    ? { start: `${year}-01-01`, end: `${year}-12-31` }
    : calendar?.month ? monthOf(year, calendar.month) : monthOf(Number(today.slice(0, 4)), Number(today.slice(5, 7)));
  const last = end < today ? end : today;
  const started = start <= today;
  const { need } = tracking;
  useEffect(() => { if (started) need?.(start, last); }, [need, started, start, last]);
  if (started && tracking.covers && !tracking.covers(start, last)) return <p>{tracking.loadProblem ?? 'Opening…'}</p>;
  return (
    <>
      <HeatMap tracking={tracking} period={period} show={show} from={start} to={end} today={today} selected={picked} onSelect={setPicked} />
      {picked && <p className="picked-day" aria-live="polite">{formatDay(picked)}: {readable(tracking, show, start, end)(picked).words}. <a href={`#/day/${picked}`}>Open this day</a></p>}
    </>
  );
}

const TYPES = { habits: Habits, goals: Goals, writing: Writing, heatmap: Heatmap };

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
