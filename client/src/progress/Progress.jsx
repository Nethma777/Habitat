import { useEffect, useMemo, useState } from 'react';
import { Bar, Title, Waiting } from '../journals/Parts.jsx';
import { useLoad } from '../journals/useLoad.js';
import { go } from '../journals/useRoute.js';
import { MoodFace } from '../today/Mood.jsx';
import Sheet from '../today/Sheet.jsx';
import { SaveStatus } from '../today/Today.jsx';
import { addDays, amountWords, formatDay, formatLongDay, isLogged } from '../tracking/tracking.js';
import HeatMap from './HeatMap.jsx';
import LineChart from './LineChart.jsx';
import { comparePeriods, daysOf, MOOD_NAMES, PERIODS, periodOf, periodTitle, summarize } from './progress.js';

const count = (number, word) => `${number} ${word}${number === 1 ? '' : 's'}`;

function DayDetails({ day, tracking }) {
  const mood = tracking.moods[day];
  const logged = tracking.habits.map((habit) => ({ habit, entry: tracking.entries[habit.id]?.[day] })).filter(({ habit, entry }) => entry && (isLogged(habit, entry) || entry.note));
  return (
    <section className="today-part day-details" aria-labelledby="day-title">
      <h2 id="day-title">{formatLongDay(day)}</h2>
      {mood && <div className="day-mood"><MoodFace mood={mood.mood} /><div><span>{MOOD_NAMES[mood.mood]}</span>{mood.note && <p>{mood.note}</p>}</div></div>}
      <ul>
        {logged.map(({ habit, entry }) => (
          <li key={habit.id} className={`petal-${habit.color}`}>
            <span className={`leaf${isLogged(habit, entry) ? ' is-on' : ''}`} aria-hidden="true" />
            <div><span>{habit.name}</span>{habit.type === 'amount' && <span className="day-amount">{amountWords(habit, entry.value)}</span>}{entry.note && <p>{entry.note}</p>}</div>
          </li>
        ))}
      </ul>
      {!mood && !logged.length && <p>Nothing logged on this day.</p>}
      <a href={`#/day/${day}`}>Open this day</a>
    </section>
  );
}

// What happened in a week, month or year. A finished one is also compared, kindly, with the one before.
function Summary({ tracking, period, from, to, today, before }) {
  const finished = to < today;
  const now = useMemo(() => summarize(tracking, from, to), [tracking.habits, tracking.entries, tracking.moods, tracking.goals, from, to]); // eslint-disable-line
  const earlier = useMemo(() => finished && before.isReady && summarize(tracking, before.from, before.to), [tracking.habits, tracking.entries, tracking.moods, tracking.goals, finished, before.from, before.to, before.isReady]); // eslint-disable-line
  const length = daysOf(from, finished ? to : today).length;
  const title = finished ? 'Looking back' : 'So far';
  const habits = [...now.habits].sort((a, b) => b.done - a.done);
  return (
    <section className="today-part summary" aria-labelledby="summary-title">
      <h2 id="summary-title">{title}</h2>
      {!now.hasData ? <p>{finished ? `Nothing was logged in this ${period}. You can still fill in any day.` : 'Your days will gather here as you log them.'}</p> : (
        <>
          <p className="summary-main">You logged a habit on <strong>{now.activeDays}</strong> of {count(length, 'day')}.</p>
          {earlier && <p>{comparePeriods(period, now, earlier, before.from)}</p>}
          {now.best && <p>Your best day was <a href={`#/day/${now.best.day}`}>{formatLongDay(now.best.day)}</a>, with {count(now.best.count, 'habit')} done.</p>}
          {Object.values(now.moods).some(Boolean) && (
            <ul className="mood-counts" aria-label="Moods">
              {Object.entries(now.moods).map(([mood, number]) => <li key={mood}><MoodFace mood={mood} /><span>{MOOD_NAMES[mood]} <strong>{number}</strong></span></li>)}
            </ul>
          )}
          {habits.length > 0 && (
            <ul className="habit-counts" aria-label="Habits">
              {habits.map(({ habit, done, best }) => (
                <li key={habit.id} className={`petal-${habit.color}`}>
                  <span>{habit.name}</span>
                  <span>{[best && `best ${amountWords(habit, best.value)}`, (done > 0 || !best) && `${count(done, 'day')} done`].filter(Boolean).join(', ')}</span>
                  <span className="goal-bar" aria-hidden="true"><span style={{ width: `${(done / length) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
          {now.goals.length > 0 && <><h3>Goals you finished</h3><ul className="done-goals">{now.goals.map((goal) => <li key={goal.id}>{goal.title}</li>)}</ul></>}
        </>
      )}
    </section>
  );
}

export default function Progress({ period, day, today, tracking, account }) {
  const { data, problem: listProblem, reload } = useLoad('/journals');
  const [show, setShow] = useState('all');
  const [picked, setPicked] = useState(today);
  const { need, covers, weekStart } = tracking;
  const [from, to] = periodOf(period, day, weekStart);
  const last = to < today ? to : today;
  const [beforeFrom, beforeTo] = periodOf(period, addDays(from, -1), weekStart);
  useEffect(() => {
    need(from, last);
    if (to < today) need(beforeFrom, beforeTo); // only a finished period is compared
  }, [need, from, last, to, today, beforeFrom, beforeTo]);

  if (!tracking.ready || !data) {
    return <Waiting account={account} problem={tracking.loadProblem ?? listProblem} onRetry={() => { tracking.reload(); reload(); }} />;
  }
  const isReady = covers(from, last);
  const selected = picked >= from && picked <= last ? picked : last;
  const habit = tracking.habits.find(({ id }) => String(id) === show);
  const view = { tracking, period, from, to, today };
  const isNow = to >= today;
  return (
    <>
      <Bar account={account} at="progress" status={tracking.status} />
      <SaveStatus tracking={tracking} />
      <Sheet journals={data.journals}>
        <nav className="day-turn" aria-label="Periods">
          <a href={`#/progress/${period}/${beforeFrom}`}>← {periodTitle(period, beforeFrom)}</a>
          {!isNow && <a href={`#/progress/${period}/${addDays(to, 1)}`}>{periodTitle(period, addDays(to, 1))} →</a>}
          {!isNow && <a href={`#/progress/${period}`}>This {period}</a>}
        </nav>
        <Title key={`${period} ${from}`}>{periodTitle(period, from)}</Title>
        <div className="progress-tools">
          <fieldset className="view-switch period-switch">
            <legend className="sr-only">Look at a</legend>
            {Object.entries(PERIODS).map(([id, name]) => (
              <label key={id}><input type="radio" name="progress-period" checked={period === id} onChange={() => go(isNow ? `/progress/${id}` : `/progress/${id}/${selected}`)} />{name}</label>
            ))}
          </fieldset>
          <label className="show-choice">Show <select value={habit || show === 'mood' ? show : 'all'} onChange={(event) => setShow(event.target.value)}>
            <option value="all">All habits</option>
            <option value="mood">Mood</option>
            {tracking.habits.map(({ id, name, isArchived }) => <option key={id} value={id}>{name}{isArchived ? ' (hidden)' : ''}</option>)}
          </select></label>
        </div>
        {!isReady ? (
          tracking.loadProblem
            ? <div role="alert"><p className="form-error">{tracking.loadProblem}</p><button type="button" onClick={tracking.reload}>Try again</button></div>
            : <p role="status">Opening…</p>
        ) : (
          <div className={`progress-grid is-${period}`}>
            <div className="progress-map">
              {tracking.habits.length === 0 && <p>Your habits will colour these days. <a href="#/habits">Choose your first habit</a></p>}
              <HeatMap {...view} show={show} selected={selected} onSelect={setPicked} />
              {habit?.type === 'amount' && <LineChart {...view} habit={habit} entries={tracking.entries[habit.id]} />}
            </div>
            <DayDetails day={selected} tracking={tracking} />
            <Summary {...view} before={{ from: beforeFrom, to: beforeTo, isReady: covers(beforeFrom, beforeTo) }} />
          </div>
        )}
      </Sheet>
    </>
  );
}
