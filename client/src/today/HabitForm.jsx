import { useState } from 'react';
import { Field, Form } from '../accounts/Form.jsx';
import Amount from './Amount.jsx';

export const HABIT_COLORS = { blue: 'Blue', lilac: 'Lilac', teal: 'Teal', blush: 'Blush', sage: 'Sage' };
const tick = (name, color) => ({ name, color, type: 'check', unit: null, direction: null, target: null, suggestions: true });
const amount = (name, color, unit, target, direction = 'up') => ({ name, color, type: 'amount', unit, direction, target, suggestions: true });
export const NEW_HABIT = tick('', 'blue');
// Nothing about weight or calories here, on purpose.
export const READY_MADE = [
  amount('Sleep', 'lilac', 'minutes', 480), amount('Drink water', 'teal', 'glasses', 8), tick('Exercise', 'blue'), amount('Read', 'sage', 'pages', null),
  tick('Stretch', 'blush'), amount('Screen time', 'blue', 'minutes', 180, 'down'), tick('Tidy up', 'sage'), tick('Call someone I love', 'blush'),
];

function Pick({ legend, name, options, value, onPick }) {
  return (
    <fieldset className="choices">
      <legend>{legend}</legend>
      {options.map(([id, label, extra]) => (
        <label key={id}><input type="radio" name={name} checked={value === id} onChange={() => onPick(id)} />{extra}<span>{label}</span></label>
      ))}
    </fieldset>
  );
}

export default function HabitForm({ habit = NEW_HABIT, action, onSend, onCancel }) {
  const isNew = !habit.id;
  const [draft, setDraft] = useState(habit);
  const set = (changes) => setDraft({ ...draft, ...changes });
  const isTime = draft.unit === 'minutes';
  const send = () => {
    const { name, color, type, unit, direction, target, suggestions } = draft;
    return onSend({ name, color, ...(isNew && { type }), unit: unit?.trim() || null, direction, target, suggestions });
  };
  return (
    <div className="habit-form">
      <Form action={action} onSend={send}>
        {(problems) => (
          <>
            <Field label="Habit" name="name" maxLength={60} autoFocus value={draft.name} onChange={(e) => set({ name: e.target.value })} problem={problems.name} />
            <Pick legend="Colour" name="color" value={draft.color} onPick={(color) => set({ color })}
              options={Object.entries(HABIT_COLORS).map(([id, name]) => [id, name, <span key="leaf" className={`leaf is-on petal-${id}`} aria-hidden="true" />])} />
            {isNew && (
              <Pick legend="How do you log it?" name="type" value={draft.type} options={[['check', 'With a tick'], ['amount', 'With a number']]}
                onPick={(type) => set(type === 'check' ? { type, unit: null, direction: null, target: null } : { type, unit: '', direction: 'up' })} />
            )}
            {draft.type === 'amount' && (
              <>
                {(isNew || !isTime) && (
                  <label className="tick"><input type="checkbox" checked={isTime} onChange={(e) => set({ unit: e.target.checked ? 'minutes' : '', target: null })} />It is an amount of time</label>
                )}
                {!isTime && <Field label="What do you count?" name="unit" maxLength={20} placeholder="glasses, pages, steps" value={draft.unit ?? ''} onChange={(e) => set({ unit: e.target.value })} problem={problems.unit} />}
                <Pick legend="What is better?" name="direction" value={draft.direction} onPick={(direction) => set({ direction })} options={[['up', 'More'], ['down', 'Less']]} />
                <div className="habit-target">
                  <span>Target, if you want one</span>
                  <Amount label="Target" unit={draft.unit} value={draft.target} onChange={(target) => set({ target })} />
                  {draft.target !== null && <button type="button" className="link" onClick={() => set({ target: null })}>No target</button>}
                  {problems.target && <p className="field-problem">{problems.target}</p>}
                  {!isNew && draft.target !== habit.target && <p className="small">A new target also counts for the days you already logged.</p>}
                </div>
                <label className="tick"><input type="checkbox" checked={draft.suggestions} onChange={(e) => set({ suggestions: e.target.checked })} />Suggest a tiny step, about 1% better than last time</label>
              </>
            )}
          </>
        )}
      </Form>
      <button type="button" className="link" onClick={onCancel}>Cancel</button>
    </div>
  );
}
