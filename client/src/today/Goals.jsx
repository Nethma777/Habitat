import { useState } from 'react';
import { Field, Form } from '../accounts/Form.jsx';
import { AskFirst } from '../journals/Parts.jsx';

const PERIODS = { week: 'Week', month: 'Month', year: 'Year' };
const CATEGORIES = ['Personal', 'Study', 'Health', 'Hobby'];

function GoalForm({ goal, period, day, tracking, onDone }) {
  const [habitId, setHabitId] = useState(goal?.habitId ?? '');
  const habits = tracking.habits.filter((habit) => !habit.isArchived || habit.id === goal?.habitId);
  const known = [...new Set([...CATEGORIES, ...tracking.goals.map((g) => g.category)])];
  const send = async ({ title, category, targetDays }) => {
    const details = { title, category: category.trim() || CATEGORIES[0], habitId: habitId || null, targetDays: habitId ? Number(targetDays) : null };
    if (goal) await tracking.changeGoal(goal.id, details);
    else await tracking.addGoal({ ...details, period, date: day });
    onDone();
  };
  return (
    <div className="goal-form">
      <Form action={goal ? 'Save goal' : 'Add goal'} onSend={send}>
        {(problems) => (
          <>
            <Field label="Goal" name="title" maxLength={200} autoFocus defaultValue={goal?.title} problem={problems.title} />
            <Field label="Kind" name="category" maxLength={40} list="goal-kinds" defaultValue={goal?.category ?? CATEGORIES[0]} problem={problems.category} />
            <datalist id="goal-kinds">{known.map((name) => <option key={name} value={name} />)}</datalist>
            {habits.length > 0 && (
              <div className="account-field">
                <label htmlFor="goal-habit">Count it with a habit</label>
                <select id="goal-habit" value={habitId} onChange={(event) => setHabitId(Number(event.target.value) || '')}>
                  <option value="">No, I'll tick it myself</option>
                  {habits.map((habit) => <option key={habit.id} value={habit.id}>{habit.name}</option>)}
                </select>
              </div>
            )}
            {habitId && <Field label="How many days?" name="targetDays" type="number" min="1" inputMode="numeric" defaultValue={goal?.targetDays ?? 5} problem={problems.targetDays ?? problems.habitId} />}
          </>
        )}
      </Form>
      <div className="goal-form-end">
        <button type="button" className="link" onClick={onDone}>Cancel</button>
        {goal && <AskFirst label="Delete goal" question={`Delete "${goal.title}"?`} onYes={() => tracking.removeGoal(goal.id).then(onDone)} />}
      </div>
    </div>
  );
}

// A goal ticked by hand, or one that counts the days of a habit by itself.
export function GoalLine({ goal, onTick, onEdit }) {
  const { title, targetDays, doneDays, isDone } = goal;
  return (
    <li className={`goal${isDone ? ' is-done' : ''}`}>
      {doneDays === null ? (
        <label><input type="checkbox" checked={isDone} onChange={onTick} /><span>{title}</span></label>
      ) : (
        <div className="goal-count">
          <span>{title}</span>
          <span className="goal-days">{doneDays} of {targetDays} days{isDone && ', finished!'}</span>
          <span className="goal-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (doneDays / targetDays) * 100)}%` }} /></span>
        </div>
      )}
      {onEdit && <button type="button" className="note-button" aria-label={`Edit ${title}`} onClick={onEdit}>Edit</button>}
    </li>
  );
}

export default function Goals({ day, tracking }) {
  const [period, setPeriod] = useState('month');
  const [open, setOpen] = useState(null); // 'new', the id of a goal being edited, or closed
  const [problem, setProblem] = useState(null);
  const act = (work) => {
    setProblem(null);
    work.catch((error) => setProblem(error.message));
  };
  const close = () => setOpen(null);
  const ofPeriod = tracking.goals.filter((goal) => goal.period === period);
  const goals = ofPeriod.filter((goal) => goal.start <= day && goal.end >= day);
  const openBefore = ofPeriod.filter((goal) => goal.end < day && goal.nextEnd >= day && !goal.isDone && !goal.isCarried);
  const kinds = [...new Set(goals.map((goal) => goal.category))].sort();
  return (
    <section className="today-part" aria-labelledby="goals-title">
      <h2 id="goals-title">Goals</h2>
      <fieldset className="view-switch period-switch">
        <legend className="sr-only">Goals for the</legend>
        {Object.entries(PERIODS).map(([id, name]) => (
          <label key={id}><input type="radio" name="period" checked={period === id} onChange={() => { setPeriod(id); close(); }} />{name}</label>
        ))}
      </fieldset>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      {kinds.map((kind) => (
        <div key={kind}>
          <h3>{kind}</h3>
          <ul className="goals">
            {goals.filter((goal) => goal.category === kind).map((goal) =>
              open === goal.id ? (
                <li key={goal.id}><GoalForm goal={goal} tracking={tracking} onDone={close} /></li>
              ) : (
                <GoalLine key={goal.id} goal={goal} onTick={() => act(tracking.changeGoal(goal.id, { isDone: !goal.isDone }))} onEdit={() => setOpen(goal.id)} />
              ),
            )}
          </ul>
        </div>
      ))}
      {openBefore.length > 0 && (
        <div className="goals-before">
          <h3>Still open from last {period}</h3>
          <ul>
            {openBefore.map((goal) => (
              <li key={goal.id}>
                <span>{goal.title}</span>
                <button type="button" aria-label={`Bring ${goal.title} to this ${period}`} onClick={() => act(tracking.carryGoal(goal))}>Bring along</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {open === 'new' ? <GoalForm key={period} period={period} day={day} tracking={tracking} onDone={close} /> : (
        <button type="button" className="add-button" onClick={() => setOpen('new')}>Add a goal for the {period}</button>
      )}
    </section>
  );
}
