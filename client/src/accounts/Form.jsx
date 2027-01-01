import { useEffect, useId, useRef, useState } from 'react';

export function Field({ label, hint, problem, ...input }) {
  const id = useId();
  return (
    <div className="account-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem || hint ? `${id}-note` : undefined}
        {...input}
      />
      {(problem || hint) && <p id={`${id}-note`} className={problem ? 'field-problem' : 'field-hint'}>{problem ?? hint}</p>}
    </div>
  );
}

export function PasswordField(props) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Field name="password" required {...props} type={shown ? 'text' : 'password'} />
      <label className="tick">
        <input type="checkbox" checked={shown} onChange={(event) => setShown(event.target.checked)} />
        Show password
      </label>
    </>
  );
}

// Collects the fields, sends them once, and shows what went wrong. `children` receives the field problems.
export function Form({ action, isDanger = false, onSend, children }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const form = useRef(null);
  useEffect(() => {
    if (error) form.current.querySelector('[aria-invalid]')?.focus();
  }, [error]);

  const send = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSend(Object.fromEntries(new FormData(form.current)));
    } catch (problem) {
      setError(problem);
    }
    setBusy(false);
  };
  const fields = error?.fields ?? {};
  return (
    <form ref={form} noValidate onSubmit={send}>
      {error && Object.keys(fields).length === 0 && <p className="form-error" role="alert">{error.message}</p>}
      {children(fields)}
      <button type="submit" className={isDanger ? 'danger' : 'primary'} aria-disabled={busy}>{busy ? 'One moment…' : action}</button>
    </form>
  );
}
