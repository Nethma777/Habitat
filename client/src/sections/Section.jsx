import { useState } from 'react';
import { GoalLine } from '../today/Goals.jsx';
import { amountWords, formatDay, isLogged, lastDays, weekdayLetter } from '../tracking/tracking.js';
import DraftText from './DraftText.jsx';
import { newId } from '../editor/newId.js';

function Habits({ section, tracking, today, days, ahead, onToggle }) {
  const dates = lastDays(today, days, ahead);
  // An empty list means all of them. Pages from before real habits hold the names of examples, which match nothing.
  const active = tracking.habits.filter((habit) => !habit.isArchived);
  const chosen = active.filter((habit) => section.content.habitIds.includes(String(habit.id)));
  const habits = chosen.length ? chosen : active;
  if (!habits.length) return <p>Your habits will show here. <a href="#/habits">Choose your first habit</a></p>;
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
