import { useState } from 'react';
import { api } from '../accounts/api.js';
import App from '../App.jsx';
import { isPage } from '../editor/storage.js';
import { fromServer } from '../editor/usePageSave.js';
import { Waiting } from './Parts.jsx';
import { monthOf } from '../tracking/tracking.js';
import { useLoad } from './useLoad.js';

// The day of a diary page. Changing it also moves the page to the right place in its journal.
function PageDay({ pageId, date, onChanged }) {
  const [problem, setProblem] = useState(null);
  const change = async ({ target }) => {
    if (!target.value || !target.validity.valid || target.value === date) return; // a year still being typed
    setProblem(null);
    try {
      await api('PATCH', `/pages/${pageId}`, { date: target.value });
      await onChanged();
    } catch (error) {
      setProblem(error.message);
    }
  };
  return (
    <>
      <label className="page-day">Day <input type="date" key={date} defaultValue={date} min="2000-01-01" max="2099-12-31" onChange={change} /></label>
      {problem && <p className="form-error" role="alert">{problem}</p>}
    </>
  );
}

function PageNav({ journalId, pageId, date, onChanged }) {
  const { data, reload } = useLoad(`/journals/${journalId}`);
  const pages = data?.pages ?? [];
  const index = pages.findIndex((page) => page.id === pageId);
  const turn = (page, label, arrow) => page && <a href={`#/page/${page.id}`} aria-label={`${label}: ${page.title}`} title={page.title}>{arrow}</a>;
  return (
    <nav className="page-nav" aria-label="Pages">
      <a className="back" href={`#/journal/${journalId}`}>{data?.journal.name ?? 'Contents'}</a>
      {date && <PageDay pageId={pageId} date={date} onChanged={() => Promise.all([reload(), onChanged()])} />}
      <span className="page-turn">
        {index > 0 && turn(pages[index - 1], 'Previous page', '←')}
        {index >= 0 && <span>{index + 1} of {pages.length}</span>}
        {index >= 0 && turn(pages[index + 1], 'Next page', '→')}
      </span>
    </nav>
  );
}

export default function PageScreen({ id, userId, today, tracking, account }) {
  const { data, problem, reload } = useLoad(`/pages/${id}`);
  const saved = data && fromServer(data.page);
  if (!saved || !isPage(saved.page)) {
    return <Waiting account={account} problem={problem ?? (saved && "This page can't be opened. Refresh Habitat and try again.")} onRetry={reload} />;
  }
  // On a month page, the goals are that month's goals, the same ones Today shows.
  const { type, year, month, date, journalId } = data.page;
  const goalMonth = type === 'month' && month ? monthOf(year, month) : null;
  return <App key={id} tracking={tracking} goalMonth={goalMonth} calendar={{ year, month }} date={date} userId={userId} saved={saved} today={today} account={account} nav={<PageNav journalId={journalId} pageId={id} date={date} onChanged={reload} />} />;
}
