import { useState } from 'react';
import { Field, Form } from '../accounts/Form.jsx';
import { COLOUR_THEMES } from '../theme/looks.js';
import JournalCover, { COVERS } from './JournalCover.jsx';

export default function JournalForm({ journal, action, onSend }) {
  const [draft, setDraft] = useState(journal);
  const change = (key) => (event) => setDraft({ ...draft, [key]: event.target.value });
  return (
    <div className="journal-form">
      <JournalCover journal={draft} />
      <Form action={action} onSend={() => onSend({ name: draft.name, year: Number(draft.year), cover: draft.cover, theme: draft.theme })}>
        {(problems) => (
          <>
            <Field label="Name" name="name" placeholder="My journal" maxLength={80} value={draft.name} onChange={change('name')} problem={problems.name} />
            <Field label="Year" name="year" type="number" value={draft.year} onChange={change('year')} problem={problems.year} />
            <fieldset className="choices">
              <legend>Cover</legend>
              {Object.entries(COVERS).map(([id, { name }]) => (
                <label key={id}><input type="radio" name="cover" value={id} checked={draft.cover === id} onChange={change('cover')} /><span>{name}</span></label>
              ))}
            </fieldset>
            <fieldset className="choices">
              <legend>Colours</legend>
              {Object.entries(COLOUR_THEMES).map(([id, { name, title, washA, washB }]) => (
                <label key={id}>
                  <input type="radio" name="theme" value={id} checked={draft.theme === id} onChange={change('theme')} />
                  <span className="colour-dot" aria-hidden="true" style={{ background: `linear-gradient(100deg, ${title} 33%, ${washA} 33% 66%, ${washB} 66%)` }} />
                  <span>{name}</span>
                </label>
              ))}
            </fieldset>
          </>
        )}
      </Form>
    </div>
  );
}
