import { useEffect, useRef, useState } from 'react';
import { Wash } from '../art/PageArt.jsx';
import { api } from './api.js';
import { Field, Form, PasswordField } from './Form.jsx';

export function Cover({ title, children }) {
  const heading = useRef(null);
  useEffect(() => heading.current.focus(), [title]); // screen readers hear the new screen
  return (
    <main className="cover">
      <div className="cover-page">
        <Wash />
        <p className="cover-name">Habitat</p>
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        {children}
      </div>
    </main>
  );
}

const Email = (props) => <Field label="Email" name="email" type="email" autoComplete="email" required {...props} />;

// Everything a person sees before they are logged in.
export default function Welcome({ notice, resetToken, onUser, onResetDone }) {
  const [screen, setScreen] = useState('login');
  const [askedFor, setAskedFor] = useState(null);
  const go = (next) => () => {
    setAskedFor(null);
    setScreen(next);
  };

  if (resetToken) {
    return (
      <Cover title="Choose a new password">
        <Form
          key="reset"
          action="Save password"
          onSend={async ({ password }) => {
            await api('POST', '/password/reset', { token: resetToken, password });
            setScreen('login');
            onResetDone('Your password is changed. Log in with the new one.');
          }}
        >
          {(problems) => <PasswordField label="New password" autoComplete="new-password" hint="At least 10 characters." problem={problems.password} />}
        </Form>
        <p className="cover-links"><button type="button" className="link" onClick={() => { onResetDone(null); setScreen('forgot'); }}>Get a new link</button></p>
      </Cover>
    );
  }

  if (screen === 'signup') {
    return (
      <Cover title="Start your journal">
        <Form
          key="signup"
          action="Sign up"
          onSend={async (details) => {
            const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
            onUser((await api('POST', '/signup', { ...details, timeZone })).user);
          }}
        >
          {(problems) => (
            <>
              <Field label="Name" name="name" autoComplete="name" required problem={problems.name} />
              <Email problem={problems.email} />
              <PasswordField label="Password" autoComplete="new-password" hint="At least 10 characters." problem={problems.password} />
              <Field
                label="Date of birth"
                name="birthDate"
                type="date"
                autoComplete="bday"
                required
                hint="Only used to check you are 13 or older. We don't keep it."
                problem={problems.birthDate}
              />
            </>
          )}
        </Form>
        <p className="cover-links">Have an account? <button type="button" className="link" onClick={go('login')}>Log in instead</button></p>
      </Cover>
    );
  }

  if (screen === 'forgot') {
    return (
      <Cover title="Forgot your password?">
        {askedFor ? (
          <p role="status">If {askedFor} has an account, we have sent a link to it. The link works once, for one hour.</p>
        ) : (
          <Form
            key="forgot"
            action="Email me a link"
            onSend={async ({ email }) => {
              await api('POST', '/password/forgot', { email });
              setAskedFor(email);
            }}
          >
            {() => <Email />}
          </Form>
        )}
        <p className="cover-links"><button type="button" className="link" onClick={go('login')}>Back to log in</button></p>
      </Cover>
    );
  }

  return (
    <Cover title="Welcome back">
      {notice && <p className="notice" role="status">{notice}</p>}
      <Form key="login" action="Log in" onSend={async (details) => onUser((await api('POST', '/login', details)).user)}>
        {() => (
          <>
            <Email />
            <PasswordField label="Password" autoComplete="current-password" />
          </>
        )}
      </Form>
      <p className="cover-links">
        <button type="button" className="link" onClick={go('forgot')}>Forgot your password?</button>
        <button type="button" className="link" onClick={go('signup')}>Create an account</button>
      </p>
    </Cover>
  );
}
