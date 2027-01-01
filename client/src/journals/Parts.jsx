import { useEffect, useRef, useState } from 'react';

const PLACES = [['today', '#/', 'Today'], ['journals', '#/journals', 'Journals'], ['progress', '#/progress', 'Progress']];
export function Bar({ account, at, status }) {
  return (
    <header className="bar">
      <a className="brand" href="#/"><strong>Habitat</strong></a>
      <nav className="places" aria-label="Main">
        {PLACES.map(([id, href, name]) => <a key={id} href={href} aria-current={at === id ? 'page' : undefined}>{name}</a>)}
      </nav>
      {status && <span className={`status${status === 'Not saved yet' ? ' is-warning' : ''}`} aria-live="polite">{status}</span>}
      {account}
    </header>
  );
}

// Takes the focus when a screen opens, so screen readers say where you are.
export function Title({ children }) {
  const heading = useRef(null);
  useEffect(() => heading.current.focus(), []);
  return <h1 ref={heading} tabIndex={-1} className="screen-title">{children}</h1>;
}

export function Waiting({ account, problem, onRetry }) {
  return (
    <>
      <Bar account={account} />
      <main className="screen">
        {problem ? (
          <>
            <p className="form-error" role="alert">{problem}</p>
            <div className="screen-actions">
              <button type="button" onClick={onRetry}>Try again</button>
              <a href="#/journals">Go to your journals</a>
            </div>
          </>
        ) : <p role="status">Opening…</p>}
      </main>
    </>
  );
}

// A button that asks once more before doing something that can't be undone.
export function AskFirst({ label, short = label, question, onYes }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" aria-label={label} onClick={() => setAsking(true)}>{short}</button>;
  return (
    <div className="ask-first" role="group" aria-label={label}>
      <p>{question}</p>
      <button type="button" autoFocus onClick={() => setAsking(false)}>Keep it</button>
      <button type="button" className="danger" onClick={() => { setAsking(false); onYes(); }}>Yes, delete it</button>
    </div>
  );
}
