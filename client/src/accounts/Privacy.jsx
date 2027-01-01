import { useState } from 'react';
import { api } from './api.js';
import { Form, PasswordField } from './Form.jsx';
import { PinField } from './Lock.jsx';
import { markOpen } from './useLock.js';

function Pin({ user, onUser, onLock }) {
  const [panel, setPanel] = useState(null); // 'set', 'remove' or closed
  const [done, setDone] = useState(null);
  const finish = (message) => ({ user: next }) => {
    markOpen();
    onUser(next);
    setPanel(null);
    setDone(message);
  };
  const open = (next) => () => { setDone(null); setPanel(panel === next ? null : next); };
  return (
    <section aria-labelledby="pin-title">
      <h2 id="pin-title">PIN lock</h2>
      <p>{user.hasPin ? 'Your PIN is on. Habitat locks when you open it again, and after 5 quiet minutes.' : 'Keep your diary closed when someone else holds your phone.'}</p>
      {done && <p className="notice" role="status">{done}</p>}
      <div className="account-buttons">
        {user.hasPin && <button type="button" onClick={onLock}>Lock now</button>}
        <button type="button" aria-expanded={panel === 'set'} onClick={open('set')}>{user.hasPin ? 'Change PIN' : 'Set a PIN'}</button>
        {user.hasPin && <button type="button" aria-expanded={panel === 'remove'} onClick={open('remove')}>Turn off</button>}
      </div>
      {panel === 'set' && (
        <Form key="set" action="Save PIN" onSend={({ pin, password }) => api('PUT', '/me/pin', { pin, password }).then(finish('Your PIN is saved.'))}>
          {(problems) => (
            <>
              <PinField label="New PIN" name="pin" hint="4 to 6 digits." problem={problems.pin} />
              <PasswordField label="Your password" autoComplete="current-password" problem={problems.password} />
            </>
          )}
        </Form>
      )}
      {panel === 'remove' && (
        <Form key="remove" action="Turn off PIN" onSend={({ password }) => api('DELETE', '/me/pin', { password }).then(finish('Your PIN is off.'))}>
          {(problems) => <PasswordField label="Your password" autoComplete="current-password" problem={problems.password} />}
        </Form>
      )}
    </section>
  );
}

const Download = () => <a className="button" href="/api/export" download>Download everything</a>;

// What this browser kept for the person: work on its way to the server, and older marks.
function forgetDevice(userId) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('habitat:') && key.split(':').includes(String(userId))) localStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked, so nothing was kept.
  }
}

function DeleteAccount({ user, onDeleted }) {
  const [asking, setAsking] = useState(false);
  return (
    <section aria-labelledby="delete-title">
      <h2 id="delete-title">Delete my account</h2>
      {!asking ? (
        <div className="account-buttons"><button type="button" onClick={() => setAsking(true)}>Delete my account</button></div>
      ) : (
        <>
          <p>This deletes every journal, page, photo, habit, mood and goal. It happens at once and can't be undone.</p>
          <p>Would you like to keep a copy first?</p>
          <div className="account-buttons"><Download /><button type="button" autoFocus onClick={() => setAsking(false)}>Keep my account</button></div>
          <Form
            action="Delete everything"
            isDanger
            onSend={async ({ password }) => {
              await api('DELETE', '/me', { password });
              onDeleted(() => forgetDevice(user.id));
            }}
          >
            {(problems) => <PasswordField label="Your password" autoComplete="current-password" problem={problems.password} />}
          </Form>
        </>
      )}
    </section>
  );
}

// The parts of the account screen about owning what you write.
export default function Privacy({ user, onUser, onLock, onDeleted }) {
  return (
    <div className="privacy">
      <Pin user={user} onUser={onUser} onLock={onLock} />
      <section aria-labelledby="download-title">
        <h2 id="download-title">Your copy</h2>
        <p>One file with all your writing, photos and tracking. You can read it without Habitat. Keep it somewhere safe, because anyone who opens it can read it.</p>
        <div className="account-buttons"><Download /></div>
      </section>
      <DeleteAccount user={user} onDeleted={onDeleted} />
    </div>
  );
}
