import { useCallback, useEffect, useRef, useState } from 'react';
import Journals from '../journals/Journals.jsx';
import Account from './Account.jsx';
import { api } from './api.js';
import Lock from './Lock.jsx';
import { lockServer, markOpen, useQuietLock, wasReopened } from './useLock.js';
import Welcome, { Cover } from './Welcome.jsx';

// Emailed links look like /#confirm?token=... The code is taken out of the address bar at once.
function takeLink() {
  const [, purpose, token] = window.location.hash.match(/^#(confirm|reset)\?token=([\w-]+)$/) ?? [];
  if (!purpose) return null;
  window.history.replaceState(null, '', window.location.pathname);
  return { purpose, token };
}

const LAST_WORDS = 500;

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
      const { user: found } = await api('GET', '/me');
      if (found.hasPin && !found.isLocked && wasReopened()) {
        await lockServer();
        found.isLocked = true;
      }
      setUser(found);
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
    const onLocked = () => setUser((known) => (known?.hasPin ? { ...known, isLocked: true } : known));
    window.addEventListener('habitat:locked', onLocked);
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
      window.removeEventListener('habitat:locked', onLocked);
    };
  }, [openLink, loadUser]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = Boolean(user?.reducedMotion);
    document.documentElement.dataset.textSize = user?.textSize ?? 'normal';
  }, [user?.reducedMotion, user?.textSize]);

  // First the journal leaves the screen, which sends its last words. Then the server closes the door.
  const lock = useCallback(() => {
    setAccountOpen(false);
    setUser((known) => known && { ...known, isLocked: true });
    setTimeout(lockServer, LAST_WORDS);
  }, []);
  useQuietLock(Boolean(user?.hasPin && !user.isLocked), lock);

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

  const deleted = (forget) => {
    changeUser(null);
    setNotice('Your account and everything in it are deleted.');
    setTimeout(forget); // after the journal has closed, so it cannot keep a last copy
  };

  if (resetToken || user === null) {
    return (
      <Welcome
        notice={notice}
        resetToken={resetToken}
        onUser={(next) => {
          setNotice(null);
          markOpen();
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

  if (user.isLocked) {
    return <Lock name={user.name} onUser={(next) => { if (next) markOpen(); changeUser(next); }} />;
  }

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
      {accountOpen && <Account user={user} onUser={changeUser} onLock={lock} onDeleted={deleted} onClose={() => setAccountOpen(false)} />}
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
