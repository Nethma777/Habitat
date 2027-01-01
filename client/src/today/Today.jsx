import { useEffect, useState } from 'react';
import { Bar, Title, Waiting } from '../journals/Parts.jsx';
import { addPage } from '../journals/addPage.js';
import { useLoad } from '../journals/useLoad.js';
import RecapOffer from '../progress/RecapOffer.jsx';
import { addDays, formatLongDay } from '../tracking/tracking.js';
import Goals from './Goals.jsx';
import HabitDay from './HabitDay.jsx';
import HabitForm, { NEW_HABIT, READY_MADE } from './HabitForm.jsx';
import Mood from './Mood.jsx';
import Sheet from './Sheet.jsx';

export function SaveStatus({ tracking: { status, problem, clearProblem } }) {
  return (
    <>
      {problem && <div className="conflict" role="alert"><p>{problem}</p><button type="button" onClick={clearProblem}>Okay</button></div>}
      {status === 'Not saved yet' && <div className="conflict" role="alert"><p>Habitat can't be reached. What you logged is kept on this device and will be saved when the connection returns.</p></div>}
    </>
  );
}

// The diary pages of a day, and a way to write another one in the journal of that year.
function Write({ day, isToday, journals }) {
  const { data, problem: listProblem } = useLoad(`/pages?date=${day}`);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const pages = data?.pages ?? [];
  const waiting = busy || (!data && !listProblem); // first see what is already written
  const write = async () => {
    if (waiting) return;
    setBusy(true);
    setProblem(null);
    const journal = journals.find((j) => j.year === Number(day.slice(0, 4))) ?? journals[0];
    try {
      await addPage({ journal, type: 'diary', day, title: pages.length ? `Dear diary ${pages.length + 1}` : undefined });
    } catch (error) {
      setProblem(error.message);
      setBusy(false);
    }
  };
  return (
    <section className="today-part" aria-labelledby="write-title">
      <h2 id="write-title">Write</h2>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      {pages.length > 0 && <ul className="day-pages">{pages.map((page) => <li key={page.id}><a href={`#/page/${page.id}`}>{page.title}</a></li>)}</ul>}
      {journals.length ? (
        <button type="button" className="add-button" aria-disabled={waiting} onClick={write}>{pages.length ? 'Write another page' : isToday ? 'Write about today' : 'Write about this day'}</button>
      ) : <a className="add-button" href="#/journals">Make your first journal</a>}
    </section>
  );
}

function Habits({ day, tracking }) {
  const [starting, setStarting] = useState(null); // a habit being added
  const habits = tracking.habits.filter((habit) => !habit.isArchived);
  const none = tracking.habits.length === 0;
  return (
    <section className="today-part" aria-labelledby="habits-title">
      <div className="today-part-head">
        <h2 id="habits-title">Habits</h2>
        {!none && <a href="#/habits">Change habits</a>}
      </div>
      {starting ? (
        <HabitForm key={starting.name} habit={starting} action="Add habit" onCancel={() => setStarting(null)} onSend={async (details) => { await tracking.addHabit(details); setStarting(null); }} />
      ) : (
        <>
          <ul className="habit-days-list">{habits.map((habit) => <HabitDay key={`${habit.id} ${day}`} habit={habit} day={day} tracking={tracking} />)}</ul>
          {none && <p>What would you like to do more, or less? Pick one to start. You can change anything about it.</p>}
          {none && <ReadyMade onPick={setStarting} />}
          {!none && habits.length === 0 && <p>All your habits are hidden.</p>}
        </>
      )}
    </section>
  );
}
export function ReadyMade({ onPick, without = [] }) {
  return (
    <div className="ready-made">
      {READY_MADE.filter((habit) => !without.includes(habit.name)).map((habit) => (
        <button type="button" key={habit.name} className={`petal-${habit.color}`} onClick={() => onPick(habit)}><span className="leaf is-on" aria-hidden="true" />{habit.name}</button>
      ))}
      <button type="button" onClick={() => onPick(NEW_HABIT)}>My own habit</button>
    </div>
  );
}

export default function Today({ day, today, tracking, account, recaps }) {
  const { data, problem: listProblem, reload } = useLoad('/journals');
  const { need } = tracking;
  const isToday = day === today;
  useEffect(() => { need(addDays(day, -31), day); }, [need, day]);

  if (!tracking.ready || !data) {
    return <Waiting account={account} problem={tracking.loadProblem ?? listProblem} onRetry={() => { tracking.reload(); reload(); }} />;
  }
  const journals = data.journals.filter((journal) => !journal.isArchived);
  return (
    <>
      <Bar account={account} at="today" status={tracking.status} />
      <SaveStatus tracking={tracking} />
      <Sheet journals={data.journals}>
        <nav className="day-turn" aria-label="Days">
          <a href={`#/day/${addDays(day, -1)}`}>← Day before</a>
          {!isToday && <a href={addDays(day, 1) === today ? '#/' : `#/day/${addDays(day, 1)}`}>Day after →</a>}
          {!isToday && <a href="#/">Today</a>}
        </nav>
        <Title key={day}>{formatLongDay(day)}</Title>
        {isToday && recaps && <RecapOffer today={today} seen={recaps.seen} tracking={tracking} onSeen={recaps.onSeen} />}
        <div className="today-grid">
          <div>
            <Mood key={`mood ${day}`} day={day} isToday={isToday} tracking={tracking} />
            <Habits day={day} tracking={tracking} />
          </div>
          <div>
            <Goals day={day} tracking={tracking} />
            <Write key={`write ${day}`} day={day} isToday={isToday} journals={journals} />
          </div>
        </div>
      </Sheet>
    </>
  );
}
