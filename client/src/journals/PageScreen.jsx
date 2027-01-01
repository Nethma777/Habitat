import App from '../App.jsx';
import { isPage } from '../editor/storage.js';
import { fromServer } from '../editor/usePageSave.js';
import { Waiting } from './Parts.jsx';
import { useLoad } from './useLoad.js';

function PageNav({ journalId, pageId }) {
  const { data } = useLoad(`/journals/${journalId}`);
  const pages = data?.pages ?? [];
  const index = pages.findIndex((page) => page.id === pageId);
  const turn = (page, label, arrow) => page && <a href={`#/page/${page.id}`} aria-label={`${label}: ${page.title}`} title={page.title}>{arrow}</a>;
  return (
    <nav className="page-nav" aria-label="Pages">
      <a className="back" href={`#/journal/${journalId}`}>{data?.journal.name ?? 'Contents'}</a>
      <span className="page-turn">
        {index > 0 && turn(pages[index - 1], 'Previous page', '←')}
        {index >= 0 && <span>{index + 1} of {pages.length}</span>}
        {index >= 0 && turn(pages[index + 1], 'Next page', '→')}
      </span>
    </nav>
  );
}

export default function PageScreen({ id, userId, today, account }) {
  const { data, problem, reload } = useLoad(`/pages/${id}`);
  const saved = data && fromServer(data.page);
  if (!saved || !isPage(saved.page)) {
    return <Waiting account={account} problem={problem ?? (saved && "This page can't be opened. Refresh Habitat and try again.")} onRetry={reload} />;
  }
  return <App key={id} userId={userId} saved={saved} today={today} account={account} nav={<PageNav journalId={data.page.journalId} pageId={id} />} />;
}
