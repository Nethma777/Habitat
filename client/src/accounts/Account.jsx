import { useId, useState } from 'react';
import { api } from './api.js';
import { Field, Form } from './Form.jsx';
import Privacy from './Privacy.jsx';
import { Cover } from './Welcome.jsx';

const ZONES = Intl.supportedValuesOf?.('timeZone') ?? [];
function Choose({ label, hint, name, options, value }) {
  const id = useId();
  return (
    <div className="account-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={value} aria-describedby={hint && `${id}-note`}>
        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
      {hint && <p id={`${id}-note`} className="field-hint">{hint}</p>}
    </div>
  );
}

export default function Account({ user, onUser, onLock, onDeleted, onClose }) {
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const logOut = (path) => async () => {
    try {
      await api('POST', path);
      onUser(null);
    } catch (problem) {
      if (problem.status === 401) onUser(null);
      else setError(problem.message);
    }
  };
  return (
    <Cover title="Your account">
      <p className="account-email">{user.email}</p>
      {saved && <p className="notice" role="status">Your changes are saved.</p>}
      <Form
        action="Save"
        onSend={async ({ name, timeZone, weekStart, textSize, reducedMotion }) => {
          setSaved(false);
          onUser((await api('PATCH', '/me', { name, timeZone, weekStart, textSize, reducedMotion: reducedMotion === 'on' })).user);
          setSaved(true);
        }}
      >
        {(problems) => (
          <>
            <Field label="Name" name="name" autoComplete="name" defaultValue={user.name} problem={problems.name} />
            <Choose label="Time zone" name="timeZone" hint="This decides when a new day starts." value={user.timeZone}
              options={[...new Set([user.timeZone, ...ZONES])].map((zone) => [zone, zone.replaceAll('_', ' ')])} />
            <Choose label="First day of the week" name="weekStart" hint="Used for weeks, calendars and new week goals." value={user.weekStart} options={[['monday', 'Monday'], ['sunday', 'Sunday']]} />
            <Choose label="Text size" name="textSize" value={user.textSize} options={[['normal', 'Normal'], ['large', 'Large'], ['larger', 'Larger']]} />
            <label className="tick">
              <input type="checkbox" name="reducedMotion" defaultChecked={user.reducedMotion} />
              Less movement
            </label>
          </>
        )}
      </Form>
      <Privacy user={user} onUser={onUser} onLock={onLock} onDeleted={onDeleted} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="account-exit">
        <button type="button" onClick={logOut('/logout')}>Log out</button>
        <button type="button" onClick={logOut('/logout-all')}>Log out on all devices</button>
      </div>
      <p className="cover-links"><button type="button" className="link" onClick={onClose}>Back to my journal</button></p>
    </Cover>
  );
}
