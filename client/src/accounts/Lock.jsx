import { useState } from 'react';
import { api } from './api.js';
import { Field, Form, PasswordField } from './Form.jsx';
import { Cover } from './Welcome.jsx';

export const PinField = (props) => <Field type="password" inputMode="numeric" maxLength={6} autoComplete="off" required {...props} />;

// Shown in place of the journal. The journal itself is not on the page behind it, and the server refuses to send it.
export default function Lock({ name, onUser }) {
  const [withPassword, setWithPassword] = useState(false);
  const [mustUsePassword, setMustUsePassword] = useState(false);
  const send = async (body) => {
    try {
      onUser((await api('POST', '/unlock', body)).user);
    } catch (error) {
      if (error.answer?.triesLeft === 0) {
        setMustUsePassword(true);
        return;
      }
      throw error;
    }
  };
  const usesPassword = withPassword || mustUsePassword;
  return (
    <Cover title={`Welcome back, ${name}`}>
      {mustUsePassword && <p className="notice" role="status">That was five wrong tries. Please use your password.</p>}
      {usesPassword ? (
        <Form key="password" action="Open my journal" onSend={({ password }) => send({ password })}>
          {() => <PasswordField label="Password" autoComplete="current-password" autoFocus />}
        </Form>
      ) : (
        <Form key="pin" action="Open my journal" onSend={({ pin }) => send({ pin })}>
          {() => <PinField label="PIN" name="pin" autoFocus />}
        </Form>
      )}
      <p className="cover-links">
        {!mustUsePassword && <button type="button" className="link" onClick={() => setWithPassword(!withPassword)}>{withPassword ? 'Use my PIN' : 'Use my password'}</button>}
        <button type="button" className="link" onClick={() => api('POST', '/logout').catch(() => {}).then(() => onUser(null))}>Log out</button>
      </p>
    </Cover>
  );
}
