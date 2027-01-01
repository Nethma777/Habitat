import { useCallback, useEffect, useRef, useState } from 'react';
import Journals from '../journals/Journals.jsx';
import Account from './Account.jsx';
import { api } from './api.js';
import Welcome, { Cover } from './Welcome.jsx';

// Emailed links look like /#confirm?token=... The code is taken out of the address bar at once.
function takeLink() {
  const [, purpose, token] = window.location.hash.match(/^#(confirm|reset)\?token=([\w-]+)$/) ?? [];
  if (!purpose) return null;
  window.history.replaceState(null, '', window.location.pathname);
  return { purpose, token };
}

export default function Root() {
  const [user, setUser] = useState(undefined); // undefined: not known yet, null: logged out
  const [problem, setProblem] = useState(null);
  const [notice, setNotice] = useState(null);
  const [resetToken, setResetToken] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const started = useRef(false);

  const loadUser = useCallback(async () => {
    setProblem(null);
    try {
      setUser((await api('GET', '/me')).user);
    } catch (error) {
      if (error.status === 401) setUser(null);
      else setProblem(error.message);
    }
  }, []);

  const openLink = useCallback(async () => {
    const link = takeLink();
    if (!link) return false;
    if (link.purpose === 'reset') setResetToken(link.token);
    if (link.purpose === 'confirm') {
      try {
        await api('POST', '/email/confirm', { token: link.token });
        setNotice('Your email is confirmed. Thank you!');
      } catch (error) {
        setNotice(error.message);
      }
    }
    return true;
  }, []);

  useEffect(() => {
    const onHash = () => openLink().then((used) => used && loadUser());
    const onLoggedOut = () => setUser((known) => (known ? null : known));
    window.addEventListener('habitat:logged-out', onLoggedOut);
    window.addEventListener('hashchange', onHash);
    if (!started.current) {
      started.current = true; // a link works once, so it must be sent once
      openLink().then(loadUser);
    }
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('habitat:logged-out', onLoggedOut);
    };
  }, [openLink, loadUser]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = Boolean(user?.reducedMotion);
  }, [user?.reducedMotion]);

  const loggedIn = Boolean(user);
  useEffect(() => {
    document.documentElement.scrollTop = 0; // the form may have been scrolled down
  }, [loggedIn, accountOpen]);

  const changeUser = (next) => {
    setUser(next);
    if (!next) {
      window.history.replaceState(null, '', window.location.pathname);
      setAccountOpen(false);
      setNotice(null);
    }
  };

  if (resetToken || user === null) {
    return (
      <Welcome
        notice={notice}
        resetToken={resetToken}
        onUser={(next) => {
          setNotice(null);
          setUser(next);
        }}
        onResetDone={(message) => {
          setResetToken(null);
          setUser(null);
          setNotice(message);
        }}
      />
    );
  }
  if (problem && !user) {
    return (
      <Cover title="Just a moment">
        <p className="form-error" role="alert">{problem}</p>
        <button type="button" className="primary" onClick={loadUser}>Try again</button>
      </Cover>
    );
  }
  if (!user) return <p className="opening" role="status">Opening your journal…</p>;

  const resend = async () => {
    try {
      await api('POST', '/email/resend');
      setNotice('We sent it again. Please check your inbox and your spam folder.');
    } catch (error) {
      setNotice(error.message);
    }
  };
  return (
    <>
      {accountOpen && <Account user={user} onUser={changeUser} onClose={() => setAccountOpen(false)} />}
      <div hidden={accountOpen}>
        {(notice || !user.emailConfirmed) && (
          <div className="reminder">
            <p role="status">{notice ?? `Please confirm your email. We sent a link to ${user.email}.`}</p>
            {notice ? (
              <button type="button" className="link" onClick={() => setNotice(null)}>Close</button>
            ) : (
              <button type="button" className="link" onClick={resend}>Send the link again</button>
            )}
          </div>
        )}
        <Journals
          key={user.id}
          userId={user.id}
          timeZone={user.timeZone}
          weekStart={user.weekStart}
          recapsSeen={user.recapsSeen}
          onUser={setUser}
          account={
            <button type="button" className="account-button" aria-label="Account" title="Account" onClick={() => setAccountOpen(true)}>
              {[...user.name][0].toUpperCase()}
            </button>
          }
        />
      </div>
    </>
  );
}
