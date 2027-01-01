import { useState } from 'react';
import { api } from './api.js';
import { Field, Form } from './Form.jsx';
import { Cover } from './Welcome.jsx';

export default function Account({ user, onUser, onClose }) {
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
        onSend={async ({ name, reducedMotion }) => {
          setSaved(false);
          onUser((await api('PATCH', '/me', { name, reducedMotion: reducedMotion === 'on' })).user);
          setSaved(true);
        }}
      >
        {(problems) => (
          <>
            <Field label="Name" name="name" autoComplete="name" defaultValue={user.name} problem={problems.name} />
            <label className="tick">
              <input type="checkbox" name="reducedMotion" defaultChecked={user.reducedMotion} />
              Less movement
            </label>
          </>
        )}
      </Form>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="account-exit">
        <button type="button" onClick={logOut('/logout')}>Log out</button>
        <button type="button" onClick={logOut('/logout-all')}>Log out on all devices</button>
      </div>
      <p className="cover-links"><button type="button" className="link" onClick={onClose}>Back to my journal</button></p>
    </Cover>
  );
}
