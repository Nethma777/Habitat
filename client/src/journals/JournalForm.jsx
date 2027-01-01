import { useState } from 'react';
import { Field, Form } from '../accounts/Form.jsx';
import { COLOUR_THEMES, THEMES } from '../theme/looks.js';
import JournalCover from './JournalCover.jsx';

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
            <fieldset className="cover-choices">
              <legend>Style</legend>
              {Object.entries(THEMES).map(([id, { name }]) => (
                <label key={id}>
                  <input type="radio" name="cover" aria-label={name} value={id} checked={draft.cover === id} onChange={() => setDraft({ ...draft, cover: id, theme: id })} />
                  <span aria-hidden="true"><JournalCover journal={{ name: draft.name, year: draft.year, cover: id }} /></span>
                  <span>{name}</span>
                </label>
              ))}
            </fieldset>
            <label className="pages-inside">
              Pages inside
              <select value={draft.theme} onChange={change('theme')}>
                {Object.entries(THEMES).map(([id, { name }]) => <option key={id} value={id}>{name}</option>)}
                {Object.hasOwn(COLOUR_THEMES, draft.theme) && <option value={draft.theme}>{THEMES.bouquet.name} in {COLOUR_THEMES[draft.theme].name}</option>}
              </select>
            </label>
            <p className="small">New pages start in this style. Pages you already made stay as they are, and you can restyle each one under Decorate, then Look.</p>
          </>
        )}
      </Form>
    </div>
  );
}
