import { useState } from 'react';
import { AskFirst, Bar, Title, Waiting } from '../journals/Parts.jsx';
import { amountWords } from '../tracking/tracking.js';
import HabitForm from './HabitForm.jsx';
import { ReadyMade, SaveStatus } from './Today.jsx';

const about = (habit) => {
  if (habit.type === 'check') return 'A tick each day';
  const better = habit.direction === 'up' ? 'More is better' : 'Less is better';
  return habit.target === null ? better : `${better}, target ${amountWords(habit, habit.target)}`;
};

export default function HabitsScreen({ tracking, account }) {
  const [open, setOpen] = useState(null); // { id } of a habit being changed, or { start } for a new one
  const [problem, setProblem] = useState(null);
  if (!tracking.ready) return <Waiting account={account} problem={tracking.loadProblem} onRetry={tracking.reload} />;
  const act = async (work) => {
    setProblem(null);
    try { await work; } catch (error) { setProblem(error.message); }
  };
  const close = () => setOpen(null);
  const shown = tracking.habits.filter((habit) => !habit.isArchived);
  const hidden = tracking.habits.filter((habit) => habit.isArchived);
  const row = (habit) => (
    <li key={habit.id} className={`petal-${habit.color}`}>
      {open?.id === habit.id ? (
        <HabitForm habit={habit} action="Save" onCancel={close} onSend={async (details) => { await tracking.changeHabit(habit.id, details); close(); }} />
      ) : (
        <div className="habit-manage">
          <span className="leaf is-on" aria-hidden="true" />
          <span><strong>{habit.name}</strong> <small>{about(habit)}</small></span>
          <span className="habit-manage-buttons">
            <button type="button" aria-label={`Edit ${habit.name}`} onClick={() => setOpen({ id: habit.id })}>Edit</button>
            <button type="button" aria-label={`${habit.isArchived ? 'Show' : 'Hide'} ${habit.name}`} onClick={() => act(tracking.changeHabit(habit.id, { isArchived: !habit.isArchived }))}>
              {habit.isArchived ? 'Show again' : 'Hide'}
            </button>
            <AskFirst label={`Delete ${habit.name}`} short="Delete" question={`Delete "${habit.name}" and every day you logged for it? This can't be undone. Hiding it keeps your history.`} onYes={() => act(tracking.removeHabit(habit.id))} />
          </span>
        </div>
      )}
    </li>
  );
  return (
    <>
      <Bar account={account} status={tracking.status} />
      <SaveStatus tracking={tracking} />
      <main className="screen">
        <a className="back" href="#/">Today</a>
        <Title>Your habits</Title>
        {problem && <p className="form-error" role="alert">{problem}</p>}
        <ul className="habit-list">{shown.map(row)}</ul>
        <section className="habit-new" aria-label="New habit">
          {open?.start ? (
            <HabitForm key={open.start.name} habit={open.start} action="Add habit" onCancel={close} onSend={async (details) => { await tracking.addHabit(details); close(); }} />
          ) : (
            <>
              <h2>Add a habit</h2>
              <ReadyMade without={tracking.habits.map((habit) => habit.name)} onPick={(start) => setOpen({ start })} />
            </>
          )}
        </section>
        {hidden.length > 0 && (
          <details className="bin"><summary>Hidden ({hidden.length})</summary><ul className="habit-list">{hidden.map(row)}</ul></details>
        )}
      </main>
    </>
  );
}
